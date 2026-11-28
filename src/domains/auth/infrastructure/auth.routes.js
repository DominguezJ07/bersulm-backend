import { Router } from 'express';
import { AuthController } from './AuthController.js';
import {
  validateRegister,
  validateLogin,
  validateRefreshToken,
  validateSearchUsers,
  validateFcmToken,
  validateBirthday,
  validateAdminBirthday,
  validateListClients,
  validateUserId,
  validateSetClientStatus,
  validateUpdateProfile,
  validateChangePassword
} from '../../../shared/middlewares/validators.js';
import { authMiddleware } from '../../../shared/middlewares/auth.middleware.js';
import { adminMiddleware } from '../../../shared/middlewares/admin.middleware.js';
import multer from 'multer';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten imágenes JPG, PNG o WebP'));
    }
  }
});

const router = Router();
const authController = new AuthController();

// Admin Client Management
router.get('/admin/users', authMiddleware, adminMiddleware, validateListClients, (req, res) =>
  authController.listClients(req, res)
);

router.get('/admin/users/summary', authMiddleware, adminMiddleware, (req, res) =>
  authController.getClientsSummary(req, res)
);

router.post('/admin/users/member-codes/backfill', authMiddleware, adminMiddleware, (req, res) =>
  authController.backfillMemberCodes(req, res)
);

router.get('/admin/users/:userId', authMiddleware, adminMiddleware, validateUserId, (req, res) =>
  authController.getClientDetail(req, res)
);

router.patch('/admin/users/:userId/status', authMiddleware, adminMiddleware, validateSetClientStatus, (req, res) =>
  authController.setClientStatus(req, res)
);

router.patch('/admin/users/:id/birthday', authMiddleware, adminMiddleware, validateAdminBirthday, (req, res) =>
  authController.setBirthdayAsAdmin(req, res)
);

router.post('/register', validateRegister, (req, res) => authController.register(req, res));

router.post('/login', validateLogin, (req, res) => authController.login(req, res));

router.get('/me', authMiddleware, (req, res) => authController.getMe(req, res));

router.post('/refresh-token', validateRefreshToken, (req, res) => authController.refreshToken(req, res));

router.post('/fcm-token', authMiddleware, validateFcmToken, (req, res) => authController.registerFcmToken(req, res));

router.get('/users/search', authMiddleware, adminMiddleware, validateSearchUsers, (req, res) =>
  authController.searchUsers(req, res)
);

router.put('/profile', authMiddleware, validateUpdateProfile, (req, res) => authController.updateProfile(req, res));

router.patch('/profile/birthday', authMiddleware, validateBirthday, (req, res) => authController.setBirthday(req, res));

router.put('/password', authMiddleware, validateChangePassword, (req, res) => authController.changePassword(req, res));

router.post('/avatar', authMiddleware, upload.single('avatar'), (req, res) => authController.updateAvatar(req, res));

export default router;
