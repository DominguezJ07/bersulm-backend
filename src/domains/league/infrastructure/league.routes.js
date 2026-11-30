import { Router } from 'express';
import multer from 'multer';
import { LeagueController } from './LeagueController.js';
import { authMiddleware, optionalAuthMiddleware } from '../../../shared/middlewares/auth.middleware.js';
import { adminMiddleware } from '../../../shared/middlewares/admin.middleware.js';
import { DomainError } from '../../../shared/domain/DomainError.js';
import { sendError } from '../../../shared/infrastructure/http/sendError.js';
import {
  validateAddLeaguePoints,
  validateGetMyLeagueEntries,
  validateAdminLeagueStandings,
  validateAdminLeagueEntries,
  validateMongoIdParam,
  validateCreateLeagueProduct,
  validateUpdateLeagueProduct,
  validateSetProductActive,
  validateSeasonParam,
  validateSetSeasonPrizes,
  validateCloseSeason
} from '../../../shared/middlewares/validators.js';

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Formato no permitido. Usa JPG, PNG o WebP'));
    }
  }
});

export const uploadLeagueProductImage = (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return sendError(res, req, new DomainError('La imagen supera el tamaño permitido (máx. 3 MB)', 413));
        }
        return sendError(res, req, new DomainError(err.message || 'Error de archivo', 400));
      }
      return sendError(res, req, new DomainError(err.message || 'Formato no permitido. Usa JPG, PNG o WebP', 400));
    }
    next();
  });
};

const router = Router();
const controller = new LeagueController();

// --- RUTAS PÚBLICAS ---
router.get('/current', optionalAuthMiddleware, (req, res) => controller.getCurrent(req, res));
router.get('/products', (req, res) => controller.listProducts(req, res));
router.get('/products/:id/image', validateMongoIdParam, (req, res) => controller.getProductImage(req, res));
router.get('/seasons/last', (req, res) => controller.getLastClosedSeason(req, res));

// --- RUTA CLIENTE AUTENTICADO ---
router.get('/me/entries', authMiddleware, validateGetMyLeagueEntries, (req, res) => controller.getMyEntries(req, res));

// --- RUTAS ADMINISTRADOR ---
router.post('/admin/points', authMiddleware, adminMiddleware, validateAddLeaguePoints, (req, res) =>
  controller.addPoints(req, res)
);

router.get('/admin/standings', authMiddleware, adminMiddleware, validateAdminLeagueStandings, (req, res) =>
  controller.getAdminStandings(req, res)
);

router.get('/admin/entries', authMiddleware, adminMiddleware, validateAdminLeagueEntries, (req, res) =>
  controller.getAdminEntries(req, res)
);

router.post('/admin/entries/:id/revert', authMiddleware, adminMiddleware, validateMongoIdParam, (req, res) =>
  controller.revertEntry(req, res)
);

router.get('/admin/products', authMiddleware, adminMiddleware, (req, res) => controller.getAdminProducts(req, res));

router.post(
  '/admin/products',
  authMiddleware,
  adminMiddleware,
  uploadLeagueProductImage,
  validateCreateLeagueProduct,
  (req, res) => controller.createProduct(req, res)
);

router.put(
  '/admin/products/:id',
  authMiddleware,
  adminMiddleware,
  uploadLeagueProductImage,
  validateUpdateLeagueProduct,
  (req, res) => controller.updateProduct(req, res)
);

router.patch('/admin/products/:id/active', authMiddleware, adminMiddleware, validateSetProductActive, (req, res) =>
  controller.setProductActive(req, res)
);

router.delete('/admin/products/:id', authMiddleware, adminMiddleware, validateMongoIdParam, (req, res) =>
  controller.deleteProduct(req, res)
);

router.get('/admin/seasons/:season', authMiddleware, adminMiddleware, validateSeasonParam, (req, res) =>
  controller.getSeason(req, res)
);

router.put('/admin/seasons/:season/prizes', authMiddleware, adminMiddleware, validateSetSeasonPrizes, (req, res) =>
  controller.setSeasonPrizes(req, res)
);

router.post('/admin/seasons/:season/close', authMiddleware, adminMiddleware, validateCloseSeason, (req, res) =>
  controller.closeSeason(req, res)
);

router.post('/admin/seasons/:season/reopen', authMiddleware, adminMiddleware, validateSeasonParam, (req, res) =>
  controller.reopenSeason(req, res)
);

router.post('/admin/seasons/:season/recalculate', authMiddleware, adminMiddleware, validateSeasonParam, (req, res) =>
  controller.recalculateSeason(req, res)
);

export default router;
