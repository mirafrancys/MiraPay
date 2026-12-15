import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mockAppSettingFindUnique = vi.fn();
const mockAppSettingUpsert = vi.fn();
const mockTaskFindUnique = vi.fn();
const mockTaskDocCreate = vi.fn();
const mockTaskDocFindUnique = vi.fn();
const mockTaskDocDelete = vi.fn();

vi.mock('../../app/prisma-client', () => ({
  default: {
    appSetting: {
      findUnique: (...args: unknown[]) => mockAppSettingFindUnique(...args),
      upsert: (...args: unknown[]) => mockAppSettingUpsert(...args),
    },
    task: {
      findUnique: (...args: unknown[]) => mockTaskFindUnique(...args),
    },
    taskDocument: {
      create: (...args: unknown[]) => mockTaskDocCreate(...args),
      findUnique: (...args: unknown[]) => mockTaskDocFindUnique(...args),
      delete: (...args: unknown[]) => mockTaskDocDelete(...args),
    },
  },
}));

import { StorageSettingsService } from '../../app/services/storage-settings.service';
import { TaskDocumentsService, MAX_DOCUMENT_SIZE_BYTES } from '../../app/services/task-documents.service';

describe('StorageSettingsService & TaskDocumentsService', () => {
  let tempDir: string;
  let storageService: StorageSettingsService;
  let docsService: TaskDocumentsService;

  beforeEach(() => {
    vi.clearAllMocks();
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mirapay-docs-'));
    storageService = new StorageSettingsService();
    docsService = new TaskDocumentsService();
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('rejects empty storage path', async () => {
    await expect(storageService.updateStoragePath('   ')).rejects.toThrow(
      'Le chemin de stockage ne peut pas être vide',
    );
  });

  it('persists a valid writable storage path', async () => {
    const customDir = path.join(tempDir, 'custom-docs');
    mockAppSettingUpsert.mockResolvedValue({ key: 'DOCUMENTS_STORAGE_PATH', value: customDir });

    const result = await storageService.updateStoragePath(customDir);

    expect(result.storagePath).toBe(path.resolve(customDir));
    expect(result.isDefault).toBe(false);
    expect(result.writable).toBe(true);
    expect(fs.existsSync(customDir)).toBe(true);
  });

  it('uploads document to configured directory linked to project, task, and date', async () => {
    mockAppSettingFindUnique.mockResolvedValue({
      key: 'DOCUMENTS_STORAGE_PATH',
      value: tempDir,
    });
    mockTaskFindUnique.mockResolvedValue({
      id: 'task-1',
      projetId: 'proj-1',
    });
    mockTaskDocCreate.mockImplementation(async ({ data }) => ({ id: 'doc-1', ...data }));

    const docDate = new Date('2026-12-13T00:00:00.000Z');
    const created = await docsService.upload({
      tacheId: 'task-1',
      userId: 'user-1',
      dateDocument: docDate,
      originalName: 'rapport-final.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('PDF-CONTENT'),
    });

    expect(created.projetId).toBe('proj-1');
    expect(created.tacheId).toBe('task-1');
    expect(created.dateDocument).toEqual(docDate);
    expect(created.cheminComplet.startsWith(path.join(tempDir, 'proj-1', 'task-1'))).toBe(true);
    expect(fs.existsSync(created.cheminComplet)).toBe(true);
  });

  it('rejects files exceeding 25 MB limit', async () => {
    const oversized = Buffer.alloc(MAX_DOCUMENT_SIZE_BYTES + 1);
    await expect(
      docsService.upload({
        tacheId: 'task-1',
        userId: 'user-1',
        dateDocument: new Date(),
        originalName: 'huge.bin',
        mimeType: 'application/octet-stream',
        buffer: oversized,
      }),
    ).rejects.toThrow('25 Mo');
  });

  it('removes physical file when deleting a document', async () => {
    const filePath = path.join(tempDir, 'sample.txt');
    fs.writeFileSync(filePath, 'hello');
    mockTaskDocFindUnique.mockResolvedValue({ id: 'doc-1', cheminComplet: filePath });
    mockTaskDocDelete.mockResolvedValue({ id: 'doc-1' });

    await docsService.remove('doc-1');

    expect(fs.existsSync(filePath)).toBe(false);
    expect(mockTaskDocDelete).toHaveBeenCalledWith({ where: { id: 'doc-1' } });
  });
});
