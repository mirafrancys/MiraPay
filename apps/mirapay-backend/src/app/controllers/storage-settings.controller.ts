import { Request, Response } from 'express';
import { storageSettingsService } from '../services/storage-settings.service';

export class StorageSettingsController {
  async getStorage(req: Request, res: Response) {
    const config = await storageSettingsService.getStorageConfig();
    res.json(config);
  }

  async updateStorage(req: Request, res: Response) {
    try {
      const storagePath = req.body?.storagePath;
      const config = await storageSettingsService.updateStoragePath(storagePath);
      res.json(config);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur de configuration';
      res.status(400).json({ error: message });
    }
  }
}

export const storageSettingsController = new StorageSettingsController();
