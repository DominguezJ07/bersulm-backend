import { Router } from 'express';
import { AppointmentController } from './AppointmentController.js';
import { authMiddleware } from '../../../shared/middlewares/auth.middleware.js';
import { adminMiddleware } from '../../../shared/middlewares/admin.middleware.js';
import {
  validateCreateAppointment,
  validateCancelAppointment,
  validateQuoteAppointment,
  validateBirthdayPerk,
  validateAdminAppointmentsQuery,
  validateMongoIdParam,
  validateUpdateAppointmentStatus,
  validateCancelAdminAppointment
} from '../../../shared/middlewares/validators.js';

const router = Router();
const controller = new AppointmentController();

router.get('/slots', (req, res) => controller.getSlots(req, res));

router.get('/quote', authMiddleware, validateQuoteAppointment, (req, res) => controller.quote(req, res));

router.get('/birthday-perk', authMiddleware, validateBirthdayPerk, (req, res) => controller.birthdayPerk(req, res));

router.get('/me/booking-limit', authMiddleware, (req, res) => controller.bookingLimit(req, res));

router.get('/user', authMiddleware, (req, res) => controller.getUserAppointments(req, res));

router.get('/stats', authMiddleware, adminMiddleware, (req, res) => controller.getStats(req, res));

router.get('/all', authMiddleware, adminMiddleware, validateAdminAppointmentsQuery, (req, res) =>
  controller.getAllAppointments(req, res)
);

router.post('/', authMiddleware, validateCreateAppointment, (req, res) => controller.create(req, res));

router.put('/:id/cancel', authMiddleware, validateMongoIdParam, validateCancelAppointment, (req, res) =>
  controller.cancel(req, res)
);

router.patch(
  '/:id/status',
  authMiddleware,
  adminMiddleware,
  validateMongoIdParam,
  validateUpdateAppointmentStatus,
  (req, res) => controller.updateStatus(req, res)
);

router.patch(
  '/:id/cancel-admin',
  authMiddleware,
  adminMiddleware,
  validateMongoIdParam,
  validateCancelAdminAppointment,
  (req, res) => controller.cancelAsAdmin(req, res)
);

export default router;
