import { Router } from 'express';
import { authMiddleware } from '../../../shared/middlewares/auth.middleware.js';
import { adminMiddleware } from '../../../shared/middlewares/admin.middleware.js';
import { NotificationController } from './NotificationController.js';

const router = Router();
const controller = new NotificationController();

router.post('/test', authMiddleware, adminMiddleware, (req, res) => controller.sendTestPush(req, res));

export default router;
