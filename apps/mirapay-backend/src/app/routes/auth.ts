import { Router } from 'express';
import { authController } from '../controllers/auth.controller';

const router = Router();

router.post('/login', authController.login);
router.post('/reset-password', authController.resetPassword);
router.get('/roles', authController.getRoles);

export default router;
