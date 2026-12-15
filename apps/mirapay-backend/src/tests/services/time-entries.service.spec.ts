import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockFindFirst = vi.fn();
const mockFindUnique = vi.fn();
const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockTaskFindUnique = vi.fn();

vi.mock('../../app/prisma-client', () => ({
  default: {
    timeEntry: {
      findFirst: (...args: unknown[]) => mockFindFirst(...args),
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
      create: (...args: unknown[]) => mockCreate(...args),
      update: (...args: unknown[]) => mockUpdate(...args),
    },
    task: {
      findUnique: (...args: unknown[]) => mockTaskFindUnique(...args),
    },
  },
}));

import { TimeEntriesService } from '../../app/services/time-entries.service';

describe('TimeEntriesService - Punch & Start/End Range', () => {
  let service: TimeEntriesService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new TimeEntriesService();
  });

  it('computes duration automatically from heureDebut and heureFin', async () => {
    mockCreate.mockImplementation(async ({ data }) => ({ id: 'te-1', ...data }));

    const result = await service.create({
      userId: 'user-1',
      projetId: 'proj-1',
      tacheId: 'task-1',
      date: new Date('2026-12-13T00:00:00.000Z'),
      heureDebut: '2026-12-13T09:00:00.000Z',
      heureFin: '2026-12-13T11:30:00.000Z',
      dureeHeures: 0,
    });

    expect(result.dureeHeures).toBe(2.5);
  });

  it('rejects time range when heureFin <= heureDebut', async () => {
    await expect(
      service.create({
        userId: 'user-1',
        projetId: 'proj-1',
        date: new Date('2026-12-13T00:00:00.000Z'),
        heureDebut: '2026-12-13T11:00:00.000Z',
        heureFin: '2026-12-13T10:00:00.000Z',
        dureeHeures: 0,
      }),
    ).rejects.toThrow("L'heure de fin doit être postérieure à l'heure de début.");
  });

  it('prevents starting a second active punch for the same user (409)', async () => {
    mockFindFirst.mockResolvedValue({ id: 'active-punch-1', enCours: true });

    await expect(service.punchIn('user-1', 'task-2')).rejects.toMatchObject({
      statusCode: 409,
    });
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('starts a punch-in and stops it with punch-out calculating dureeHeures', async () => {
    mockFindFirst.mockResolvedValue(null);
    mockTaskFindUnique.mockResolvedValue({
      id: 'task-1',
      projetId: 'proj-1',
      tacheFacturable: true,
    });
    const start = new Date(Date.now() - 90 * 60 * 1000); // 1.5h ago
    mockCreate.mockResolvedValue({
      id: 'punch-1',
      userId: 'user-1',
      projetId: 'proj-1',
      tacheId: 'task-1',
      heureDebut: start,
      enCours: true,
      dureeHeures: 0,
    });

    const started = await service.punchIn('user-1', 'task-1', 'Dev API');
    expect(started.enCours).toBe(true);

    mockFindUnique.mockResolvedValue(started);
    mockUpdate.mockImplementation(async ({ data }) => ({ ...started, ...data }));

    const stopped = await service.punchOut('punch-1', 'Terminé');
    expect(stopped.enCours).toBe(false);
    expect(stopped.dureeHeures).toBeGreaterThanOrEqual(1.49);
    expect(stopped.dureeHeures).toBeLessThanOrEqual(1.51);
  });
});
