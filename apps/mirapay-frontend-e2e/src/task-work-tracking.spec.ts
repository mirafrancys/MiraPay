import { test, expect } from '@playwright/test';

test.describe('Task Work Tracking - Documents, Punch, Time Range & Notes', () => {
  const mockProject = {
    id: 'proj-1',
    clientId: 'client-1',
    nom: 'Projet Alpha',
    statut: 'enCours',
    typeFacturation: 'horaire',
    dateDebut: '2026-12-01T00:00:00.000Z',
    heuresBanqueConsommees: 0,
    client: { id: 'client-1', nomLegal: 'Client Test' },
  };

  const mockTask = {
    id: 'task-1',
    projetId: 'proj-1',
    titre: 'Développement API',
    description: 'Implémenter les endpoints',
    type: 'développement',
    tacheFacturable: true,
    priorite: 'haute',
    statut: 'en_cours',
  };

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: 'user-1',
          username: 'admin',
          email: 'admin@mirapay.local',
          firstName: 'Admin',
          lastName: 'Système',
          isActive: true,
          role: { name: 'ADMIN' },
        }),
      );
    });

    await page.route('**/api/projects/proj-1', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockProject) });
    });
    await page.route('**/api/tasks/project/proj-1', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([mockTask]) });
    });
    await page.route('**/api/clients', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    });
    await page.route('**/api/settings/storage', async (route) => {
      if (route.request().method() === 'PUT') {
        const body = route.request().postDataJSON();
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ storagePath: body.storagePath, isDefault: false, writable: true }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ storagePath: 'C:\\MiraPay\\storage\\documents', isDefault: true, writable: true }),
      });
    });
  });

  test('configures storage path, uploads document, adds note, and uses Punch In/Out & time range', async ({ page }) => {
    const documents: unknown[] = [];
    const notes: unknown[] = [];
    const entries: unknown[] = [];
    let activePunch: Record<string, unknown> | null = null;

    await page.route('**/api/tasks/task-1/documents', async (route) => {
      if (route.request().method() === 'POST') {
        const doc = {
          id: 'doc-1',
          projetId: 'proj-1',
          tacheId: 'task-1',
          userId: 'user-1',
          dateDocument: '2026-12-13T00:00:00.000Z',
          nomOriginal: 'spec.txt',
          nomStocke: 'uuid-spec.txt',
          mimeType: 'text/plain',
          tailleOctets: 12,
          cheminComplet: 'D:\\Docs\\proj-1\\task-1\\uuid-spec.txt',
          projet: { id: 'proj-1', nom: 'Projet Alpha' },
        };
        documents.push(doc);
        await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(doc) });
        return;
      }
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(documents) });
    });

    await page.route('**/api/tasks/task-1/notes', async (route) => {
      if (route.request().method() === 'POST') {
        const body = route.request().postDataJSON();
        const note = {
          id: 'note-1',
          tacheId: 'task-1',
          userId: 'user-1',
          contenu: body.contenu,
          createdAt: '2026-12-13T15:00:00.000Z',
          user: { firstName: 'Admin', lastName: 'Système' },
        };
        notes.push(note);
        await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(note) });
        return;
      }
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(notes) });
    });

    await page.route('**/api/time-entries/active**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(activePunch) });
    });

    await page.route('**/api/time-entries/punch-in', async (route) => {
      activePunch = {
        id: 'punch-1',
        userId: 'user-1',
        projetId: 'proj-1',
        tacheId: 'task-1',
        date: '2026-12-13T15:00:00.000Z',
        heureDebut: '2026-12-13T15:00:00.000Z',
        enCours: true,
        dureeHeures: 0,
      };
      entries.push(activePunch);
      await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(activePunch) });
    });

    await page.route('**/api/time-entries/punch-1/punch-out', async (route) => {
      activePunch = null;
      entries[0] = {
        ...(entries[0] as Record<string, unknown>),
        enCours: false,
        heureFin: '2026-12-13T16:00:00.000Z',
        dureeHeures: 1,
      };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(entries[0]) });
    });

    await page.route('**/api/time-entries?*', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(entries) });
    });

    await page.route('**/api/time-entries', async (route) => {
      if (route.request().method() === 'POST') {
        const body = route.request().postDataJSON();
        const created = { id: 'te-range-1', ...body, dureeHeures: 2.5 };
        entries.push(created);
        await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(created) });
        return;
      }
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(entries) });
    });

    await page.goto('/projects/proj-1');

    // Configure storage path
    await page.fill('#storagePathInput', 'D:\\Docs');
    await page.locator('.storage-config-card button').click();
    await expect(page.locator('.work-success')).toBeVisible();

    // Open Task Work Tracking panel
    await page.locator('.tasks-table tbody tr button').first().click();
    await expect(page.locator('.task-work-panel')).toBeVisible();

    // Upload document with date
    await page.fill('#docDate', '2026-12-13');
    await page.setInputFiles('#docFile', {
      name: 'spec.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('hello world!'),
    });
    await page.locator('.doc-upload-form button').click();
    await expect(page.locator('.task-work-panel')).toContainText('spec.txt');

    // Add follow-up note
    await page.fill('#taskNoteInput', 'Validation terminée');
    await page.locator('.note-form button').click();
    await expect(page.locator('.task-work-panel')).toContainText('Validation terminée');

    // Punch In & Punch Out
    await page.getByRole('button', { name: 'Punch In' }).click();
    await expect(page.getByRole('button', { name: 'Punch Out' })).toBeVisible();
    await page.getByRole('button', { name: 'Punch Out' }).click();
    await expect(page.getByRole('button', { name: 'Punch In' })).toBeVisible();

    // Manual start/end time range
    await page.fill('#rangeStart', '2026-12-13T09:00');
    await page.fill('#rangeEnd', '2026-12-13T11:30');
    await page.locator('.time-range-form button').click();
    await expect(page.locator('.task-work-panel')).toContainText('2.5 h');
  });
});
