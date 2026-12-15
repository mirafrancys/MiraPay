import fs from 'fs';
import path from 'path';
import prisma from '../prisma-client';

export const DOCUMENTS_STORAGE_KEY = 'DOCUMENTS_STORAGE_PATH';

export interface StorageConfigResult {
  storagePath: string;
  isDefault: boolean;
  writable: boolean;
}

export class StorageSettingsService {
  getDefaultStoragePath(): string {
    const envPath = process.env['DOCUMENTS_STORAGE_PATH']?.trim();
    if (envPath) {
      return path.resolve(envPath);
    }
    return path.resolve(process.cwd(), 'storage', 'documents');
  }

  async getStorageConfig(): Promise<StorageConfigResult> {
    const setting = await prisma.appSetting.findUnique({
      where: { key: DOCUMENTS_STORAGE_KEY },
    });

    const isDefault = !setting || !setting.value.trim();
    const storagePath = isDefault ? this.getDefaultStoragePath() : path.resolve(setting.value.trim());
    const writable = this.ensureWritableDirectory(storagePath);

    return { storagePath, isDefault, writable };
  }

  async updateStoragePath(rawPath: string): Promise<StorageConfigResult> {
    const trimmed = rawPath?.trim();
    if (!trimmed) {
      throw new Error('Le chemin de stockage ne peut pas être vide');
    }

    const resolvedPath = path.resolve(trimmed);
    const writable = this.ensureWritableDirectory(resolvedPath);
    if (!writable) {
      throw new Error(`Le répertoire n'est pas accessible en écriture : ${resolvedPath}`);
    }

    await prisma.appSetting.upsert({
      where: { key: DOCUMENTS_STORAGE_KEY },
      update: { value: resolvedPath },
      create: { key: DOCUMENTS_STORAGE_KEY, value: resolvedPath },
    });

    return { storagePath: resolvedPath, isDefault: false, writable: true };
  }

  private ensureWritableDirectory(dirPath: string): boolean {
    try {
      fs.mkdirSync(dirPath, { recursive: true });
      fs.accessSync(dirPath, fs.constants.W_OK);
      return true;
    } catch {
      return false;
    }
  }
}

export const storageSettingsService = new StorageSettingsService();
