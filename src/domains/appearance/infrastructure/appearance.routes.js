import { Router } from 'express';
import { AppearanceController } from './AppearanceController.js';
import { authMiddleware } from '../../../shared/middlewares/auth.middleware.js';
import { adminMiddleware } from '../../../shared/middlewares/admin.middleware.js';
import {
  validateSetActiveTheme,
  validateCreateThemeSchedule,
  validateCreateSuggestedSchedules,
  validateThemeScheduleId
} from '../../../shared/middlewares/validators.js';

const router = Router();
const controller = new AppearanceController();

// GET /active → público. Header: Cache-Control: public, max-age=60, stale-while-revalidate=300
router.get('/active', (req, res) => controller.getActive(req, res));

// GET /themes → authMiddleware + adminMiddleware
router.get('/themes', authMiddleware, adminMiddleware, (req, res) => controller.getThemes(req, res));

// PUT /active → admin. body { themeKey: string, until?: ISO string | null }
router.put('/active', authMiddleware, adminMiddleware, validateSetActiveTheme, (req, res) =>
  controller.setManual(req, res)
);

// DELETE /active → admin (vuelve a automático)
router.delete('/active', authMiddleware, adminMiddleware, (req, res) => controller.clearManual(req, res));

// GET /schedules → admin
router.get('/schedules', authMiddleware, adminMiddleware, (req, res) => controller.listSchedules(req, res));

// POST /schedules → admin. body { themeKey, label?, startDate, endDate } (YYYY-MM-DD)
router.post('/schedules', authMiddleware, adminMiddleware, validateCreateThemeSchedule, (req, res) =>
  controller.createSchedule(req, res)
);

// POST /schedules/suggested → admin. body { year: number entre año actual y +1 }
router.post('/schedules/suggested', authMiddleware, adminMiddleware, validateCreateSuggestedSchedules, (req, res) =>
  controller.createSuggested(req, res)
);

// DELETE /schedules/:id → admin (isMongoId)
router.delete('/schedules/:id', authMiddleware, adminMiddleware, validateThemeScheduleId, (req, res) =>
  controller.deleteSchedule(req, res)
);

export default router;
