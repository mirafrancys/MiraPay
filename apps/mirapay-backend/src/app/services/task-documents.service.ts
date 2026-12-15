import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import prisma from '../prisma-client';
import { storageSettingsService } from './storage-settings.service';

export const MAX_DOCUMENT_SIZE_BYTES = 25 * 1024 * 1024; // 25 Mo

export interface UploadTaskDocumentInput {
  tacheId: string;
  userId: string;
  dateDocument: Date;
  originalName: string;
  mimeType: string;
  buffer: Buffer;
}

export interface DocumentFilters {
  projetId?: string;
  tacheId?: string;
  date?: string;
}

export class TaskDocumentsService {
  private sanitizeFilename(filename: string): string {
    const base = path.basename(filename).replace(/[^a-zA-Z0-9._-]/g, '_');
    return base || 'document';
  }

  async upload(input: UploadTaskDocumentInput) {
    if (!input.buffer || input.buffer.length === 0) {
      throw new Error('Fichier vide ou manquant');
    }
    if (input.buffer.length > MAX_DOCUMENT_SIZE_BYTES) {
      throw new Error('La taille du document dépasse la limite autorisée de 25 Mo');
    }

    const task = await prisma.task.findUnique({
      where: { id: input.tacheId },
      select: { id: true, projetId: true },
    });
    if (!task) {
      throw new Error('Tâche introuvable');
    }

    const { storagePath, writable } = await storageSettingsService.getStorageConfig();
    if (!writable) {
      throw new Error(`Répertoire de stockage inaccessible en écriture : ${storagePath}`);
    }

    const sanitized = this.sanitizeFilename(input.originalName);
    const nomStocke = `${crypto.randomUUID()}-${sanitized}`;
    const targetDir = path.resolve(storagePath, task.projetId, task.id);
    const resolvedRoot = path.resolve(storagePath);

    if (!targetDir.startsWith(resolvedRoot)) {
      throw new Error('Chemin de stockage invalide');
    }

    fs.mkdirSync(targetDir, { recursive: true });
    const fullPath = path.join(targetDir, nomStocke);
    fs.writeFileSync(fullPath, input.buffer);

    return prisma.taskDocument.create({
      data: {
        projetId: task.projetId,
        tacheId: task.id,
        userId: input.userId,
        dateDocument: input.dateDocument,
        nomOriginal: input.originalName,
        nomStocke,
        mimeType: input.mimeType || 'application/octet-stream',
        tailleOctets: input.buffer.length,
        cheminComplet: fullPath,
      },
      include: {
        projet: { select: { id: true, nom: true } },
        tache: { select: { id: true, titre: true } },
        user: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  async findAll(filters: DocumentFilters) {
    const where: Record<string, unknown> = {};
    if (filters.projetId) where['projetId'] = filters.projetId;
    if (filters.tacheId) where['tacheId'] = filters.tacheId;
    if (filters.date) {
      const start = new Date(`${filters.date}T00:00:00.000Z`);
      const end = new Date(`${filters.date}T23:59:59.999Z`);
      if (!isNaN(start.getTime())) {
        where['dateDocument'] = { gte: start, lte: end };
      }
    }

    return prisma.taskDocument.findMany({
      where,
      include: {
        projet: { select: { id: true, nom: true } },
        tache: { select: { id: true, titre: true } },
        user: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: [{ dateDocument: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async findById(id: string) {
    return prisma.taskDocument.findUnique({
      where: { id },
      include: {
        projet: { select: { id: true, nom: true } },
        tache: { select: { id: true, titre: true } },
      },
    });
  }

  async remove(id: string) {
    const doc = await prisma.taskDocument.findUnique({ where: { id } });
    if (!doc) {
      throw new Error('Document introuvable');
    }

    if (doc.cheminComplet && fs.existsSync(doc.cheminComplet)) {
      fs.unlinkSync(doc.cheminComplet);
    }

    return prisma.taskDocument.delete({ where: { id } });
  }
}

export const taskDocumentsService = new TaskDocumentsService();
