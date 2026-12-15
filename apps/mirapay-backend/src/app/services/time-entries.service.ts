import prisma from '../prisma-client';
import { TimeEntry, Prisma } from '@mirapay/prisma';
import { HttpError } from '../utils/http-error';

export class TimeEntriesService {
  computeDurationHours(start: Date, end: Date): number {
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new HttpError(400, 'Heures de début ou de fin invalides.');
    }
    const diffMs = end.getTime() - start.getTime();
    if (diffMs <= 0) {
      throw new HttpError(400, "L'heure de fin doit être postérieure à l'heure de début.");
    }
    return Math.max(0.01, Math.round((diffMs / 3600000) * 100) / 100);
  }

  private normalizeTimeRange<T extends { heureDebut?: unknown; heureFin?: unknown; dureeHeures?: unknown }>(
    data: T,
  ): T {
    const next = { ...data };
    if (next.heureDebut && next.heureFin) {
      const start = new Date(next.heureDebut as string | Date);
      const end = new Date(next.heureFin as string | Date);
      next.heureDebut = start;
      next.heureFin = end;
      next.dureeHeures = this.computeDurationHours(start, end);
    }
    return next;
  }

  async create(data: Prisma.TimeEntryUncheckedCreateInput): Promise<TimeEntry> {
    const formatted = this.normalizeTimeRange(data);
    return prisma.timeEntry.create({ data: formatted });
  }

  async findAll(filters: {
    projetId?: string;
    userId?: string;
    tacheId?: string;
    statut?: string;
    estFacturable?: boolean;
    dateDebut?: string;
    dateFin?: string;
  }): Promise<TimeEntry[]> {
    const where: Prisma.TimeEntryWhereInput = {};

    if (filters.projetId) where.projetId = filters.projetId;
    if (filters.userId) where.userId = filters.userId;
    if (filters.tacheId) where.tacheId = filters.tacheId;
    if (filters.statut) where.statut = filters.statut;
    if (filters.estFacturable !== undefined) {
      where.estFacturable = filters.estFacturable;
    }

    if (filters.dateDebut || filters.dateFin) {
      where.date = {};
      if (filters.dateDebut) where.date.gte = new Date(filters.dateDebut);
      if (filters.dateFin) where.date.lte = new Date(filters.dateFin);
    }

    return prisma.timeEntry.findMany({
      where,
      include: {
        projet: { select: { nom: true } },
        tache: { select: { titre: true } },
        user: { select: { username: true } },
      },
      orderBy: { date: 'desc' },
    });
  }

  async findOne(id: string): Promise<TimeEntry | null> {
    return prisma.timeEntry.findUnique({
      where: { id },
    });
  }

  async getActivePunch(userId: string): Promise<TimeEntry | null> {
    return prisma.timeEntry.findFirst({
      where: { userId, enCours: true },
      include: {
        projet: { select: { nom: true } },
        tache: { select: { titre: true } },
      },
    });
  }

  async punchIn(userId: string, tacheId: string, commentaire?: string): Promise<TimeEntry> {
    const existing = await this.getActivePunch(userId);
    if (existing) {
      throw new HttpError(409, 'Un punch est déjà actif pour cet utilisateur.');
    }

    const task = await prisma.task.findUnique({
      where: { id: tacheId },
      select: { id: true, projetId: true, tacheFacturable: true },
    });
    if (!task) {
      throw new HttpError(404, 'Tâche introuvable.');
    }

    const now = new Date();
    return prisma.timeEntry.create({
      data: {
        userId,
        projetId: task.projetId,
        tacheId: task.id,
        date: now,
        heureDebut: now,
        enCours: true,
        dureeHeures: 0,
        estFacturable: task.tacheFacturable,
        commentaire: commentaire || null,
      },
      include: {
        projet: { select: { nom: true } },
        tache: { select: { titre: true } },
      },
    });
  }

  async punchOut(id: string, commentaire?: string): Promise<TimeEntry> {
    const entry = await prisma.timeEntry.findUnique({ where: { id } });
    if (!entry) {
      throw new HttpError(404, 'Punch introuvable.');
    }
    if (!entry.enCours || !entry.heureDebut) {
      throw new HttpError(400, "Ce punch n'est plus actif.");
    }

    const now = new Date();
    const effectiveEnd = now.getTime() > entry.heureDebut.getTime() ? now : new Date(entry.heureDebut.getTime() + 1000);
    const dureeHeures = this.computeDurationHours(entry.heureDebut, effectiveEnd);

    return prisma.timeEntry.update({
      where: { id },
      data: {
        heureFin: effectiveEnd,
        enCours: false,
        dureeHeures,
        ...(commentaire !== undefined ? { commentaire } : {}),
      },
      include: {
        projet: { select: { nom: true } },
        tache: { select: { titre: true } },
      },
    });
  }

  async update(id: string, data: Prisma.TimeEntryUncheckedUpdateInput): Promise<TimeEntry> {
    const entry = await prisma.timeEntry.findUnique({ where: { id } });
    if (entry && entry.statut === 'facture') {
      throw new HttpError(400, "Une entrée de temps au statut 'facture' ne peut plus être modifiée.");
    }

    const formatted = this.normalizeTimeRange(data);
    return prisma.timeEntry.update({
      where: { id },
      data: formatted,
    });
  }

  async approve(id: string): Promise<TimeEntry> {
    return this.update(id, { statut: 'approuve' });
  }

  async remove(id: string): Promise<TimeEntry> {
    const entry = await prisma.timeEntry.findUnique({ where: { id } });
    if (entry && entry.statut === 'facture') {
      throw new HttpError(400, "Une entrée de temps au statut 'facture' ne peut plus être supprimée.");
    }

    return prisma.timeEntry.delete({ where: { id } });
  }
}
