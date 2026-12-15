import fs from 'fs';
import { Request, Response } from 'express';
import { taskDocumentsService } from '../services/task-documents.service';

export class TaskDocumentsController {
  async list(req: Request, res: Response) {
    const { projetId, tacheId, date } = req.query as Record<string, string | undefined>;
    const docs = await taskDocumentsService.findAll({ projetId, tacheId, date });
    res.json(docs);
  }

  async listByTask(req: Request, res: Response) {
    const docs = await taskDocumentsService.findAll({ tacheId: req.params['taskId'] as string });
    res.json(docs);
  }

  async upload(req: Request, res: Response) {
    try {
      const file = req.file;
      if (!file) {
        return res.status(400).json({ error: 'Aucun fichier fourni' });
      }

      const taskId = req.params['taskId'] as string;
      const userId = typeof req.body?.userId === 'string' ? req.body.userId.trim() : '';
      const rawDate = typeof req.body?.dateDocument === 'string' ? req.body.dateDocument.trim() : '';

      if (!userId) {
        return res.status(400).json({ error: 'userId requis' });
      }

      const parsedDate = rawDate ? new Date(rawDate) : new Date();
      if (isNaN(parsedDate.getTime())) {
        return res.status(400).json({ error: 'dateDocument invalide' });
      }

      const doc = await taskDocumentsService.upload({
        tacheId: taskId,
        userId,
        dateDocument: parsedDate,
        originalName: file.originalname,
        mimeType: file.mimetype,
        buffer: file.buffer,
      });

      return res.status(201).json(doc);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur lors du téléversement';
      const status = message === 'Tâche introuvable' ? 404 : 400;
      return res.status(status).json({ error: message });
    }
  }

  async download(req: Request, res: Response) {
    const doc = await taskDocumentsService.findById(req.params['id'] as string);
    if (!doc || !fs.existsSync(doc.cheminComplet)) {
      return res.status(404).json({ error: 'Document introuvable' });
    }

    return res.download(doc.cheminComplet, doc.nomOriginal);
  }

  async delete(req: Request, res: Response) {
    try {
      await taskDocumentsService.remove(req.params['id'] as string);
      return res.json({ message: 'Document supprimé' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Document introuvable';
      return res.status(404).json({ error: message });
    }
  }
}

export const taskDocumentsController = new TaskDocumentsController();
