import { Router } from 'express';
import { storageSettingsController } from '../controllers/storage-settings.controller';

const router = Router();

router.get('/storage', storageSettingsController.getStorage);
router.put('/storage', storageSettingsController.updateStorage);

export default router;
