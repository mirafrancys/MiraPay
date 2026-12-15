import { Router } from 'express';
import multer from 'multer';
import { tasksController } from '../controllers/tasks.controller';
import { taskDocumentsController } from '../controllers/task-documents.controller';
import { MAX_DOCUMENT_SIZE_BYTES } from '../services/task-documents.service';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_DOCUMENT_SIZE_BYTES },
});

// Get tasks by project
router.get('/project/:projectId', tasksController.getByProject);

// Get one by ID
router.get('/:id', tasksController.getOne);

// Create task
router.post('/', tasksController.create);

// Update task
router.patch('/:id', tasksController.update);

// Delete task
router.delete('/:id', tasksController.delete);

// Task Notes
router.get('/:taskId/notes', tasksController.getNotes);
router.post('/:taskId/notes', tasksController.addNote);

// Task Documents
router.get('/:taskId/documents', taskDocumentsController.listByTask);
router.post('/:taskId/documents', upload.single('file'), taskDocumentsController.upload);

export default router;
