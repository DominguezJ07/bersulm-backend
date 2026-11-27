import { Router } from 'express';
import multer from 'multer';
import { RaffleController } from './RaffleController.js';
import { authMiddleware } from '../../../shared/middlewares/auth.middleware.js';
import { adminMiddleware } from '../../../shared/middlewares/admin.middleware.js';
import {
  validateAdminCreateRaffle,
  validateAdminUpdateRaffle,
  validateAdminExtendRaffle,
  validateAdminCancelRaffle,
  validateRaffleIdParam,
  validateAddRosterParticipants,
  validateUpdateRosterParticipant,
  validateRosterParticipantId
} from '../../../shared/middlewares/validators.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Solo se permiten imágenes JPG, PNG o WebP'));
  }
});

const router = Router();
const controller = new RaffleController();

// PÚBLICAS
router.get('/next', (req, res) => controller.getNext(req, res));
router.get('/current', (req, res) => controller.getCurrent(req, res));
router.get('/history', (req, res) => controller.getHistory(req, res));

// ROSTER (ADMIN)
router.get('/roster', authMiddleware, adminMiddleware, (req, res) => controller.getRoster(req, res));
router.post('/roster', authMiddleware, adminMiddleware, validateAddRosterParticipants, (req, res) =>
  controller.addRosterParticipants(req, res)
);
router.patch(
  '/roster/:participantId',
  authMiddleware,
  adminMiddleware,
  validateRosterParticipantId,
  validateUpdateRosterParticipant,
  (req, res) => controller.updateRosterParticipant(req, res)
);
router.delete('/roster/:participantId', authMiddleware, adminMiddleware, validateRosterParticipantId, (req, res) =>
  controller.deleteRosterParticipant(req, res)
);

// ADMIN
router.get('/admin', authMiddleware, adminMiddleware, (req, res) => controller.getAdminRaffles(req, res));
router.post(
  '/admin',
  authMiddleware,
  adminMiddleware,
  upload.array('images', 3),
  validateAdminCreateRaffle,
  (req, res) => controller.createRaffle(req, res)
);
router.get('/admin/:raffleId', authMiddleware, adminMiddleware, validateRaffleIdParam, (req, res) =>
  controller.getAdminRaffle(req, res)
);
router.patch(
  '/admin/:raffleId',
  authMiddleware,
  adminMiddleware,
  upload.array('images', 3),
  validateAdminUpdateRaffle,
  (req, res) => controller.updateRaffle(req, res)
);
router.patch('/admin/:raffleId/extend', authMiddleware, adminMiddleware, validateAdminExtendRaffle, (req, res) =>
  controller.extendRaffle(req, res)
);
router.post('/admin/:raffleId/cancel', authMiddleware, adminMiddleware, validateAdminCancelRaffle, (req, res) =>
  controller.cancelRaffle(req, res)
);
router.delete('/admin/:raffleId', authMiddleware, adminMiddleware, validateRaffleIdParam, (req, res) =>
  controller.deleteRaffle(req, res)
);
router.post('/admin/:raffleId/spin', authMiddleware, adminMiddleware, validateRaffleIdParam, (req, res) =>
  controller.spin(req, res)
);

export default router;
