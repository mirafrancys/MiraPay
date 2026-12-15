import { Router } from 'express';
import { taskDocumentsController } from '../controllers/task-documents.controller';

const router = Router();

router.get('/', taskDocumentsController.list);
router.get('/:id/download', taskDocumentsController.download);
router.delete('/:id', taskDocumentsController.delete);

export default router;
