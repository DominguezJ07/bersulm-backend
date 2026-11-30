import { body, param, query, validationResult } from 'express-validator';

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg }))
    });
  }
  next();
};

const validateName = () =>
  body('name')
    .isString()
    .withMessage('El nombre debe ser un texto')
    .bail()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('El nombre debe tener entre 2 y 50 caracteres')
    .bail()
    .matches(/\p{L}.*\p{L}/u)
    .withMessage('El nombre debe contener al menos 2 letras');

export const validateRegister = [
  body('role').not().exists().withMessage('No permitido'),
  validateName(),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Valid email is required')
    .isLength({ max: 120 })
    .withMessage('Email must be at most 120 characters'),
  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Phone is required')
    .isLength({ max: 20 })
    .withMessage('Phone must be at most 20 characters'),
  body('password').isLength({ min: 6, max: 72 }).withMessage('Password must be between 6 and 72 characters'),
  body('birthday')
    .optional({ nullable: true })
    .custom((value) => {
      if (value === null || value === undefined) return true;
      if (typeof value !== 'object') {
        throw new Error('birthday must be null or an object with month and day');
      }
      if (!Number.isInteger(value.month) || value.month < 1 || value.month > 12) {
        throw new Error('birthday.month must be an integer between 1 and 12');
      }
      if (!Number.isInteger(value.day) || value.day < 1 || value.day > 31) {
        throw new Error('birthday.day must be an integer between 1 and 31');
      }
      return true;
    }),
  handleValidationErrors
];

export const validateLogin = [
  body('email').trim().isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
  handleValidationErrors
];

export const validateRefreshToken = [
  body('refreshToken').notEmpty().withMessage('Refresh token is required'),
  handleValidationErrors
];

export const validateUpdateProfile = [
  validateName().optional(),
  body('phone').optional().trim().isLength({ max: 20 }).withMessage('El teléfono debe tener máximo 20 caracteres'),
  handleValidationErrors
];

export const validateChangePassword = [
  body('currentPassword').notEmpty().withMessage('La contraseña actual es requerida'),
  body('newPassword')
    .isLength({ min: 6, max: 72 })
    .withMessage('La nueva contraseña debe tener entre 6 y 72 caracteres'),
  handleValidationErrors
];

export const validateCreateAppointment = [
  body('serviceId').isMongoId().withMessage('Service ID must be a valid Mongo ID'),
  body('date')
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('Date must be in YYYY-MM-DD format')
    .custom((value) => {
      const [y, m, d] = value.split('-').map(Number);
      const date = new Date(y, m - 1, d);
      if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
        throw new Error('Date is invalid');
      }
      return true;
    }),
  body('time')
    .matches(/^\d{2}:\d{2}$/)
    .withMessage('Time must be in HH:mm format'),
  body('applyBirthdayDiscount')
    .optional()
    .custom((value) => typeof value === 'boolean')
    .withMessage('applyBirthdayDiscount debe ser verdadero o falso'),
  handleValidationErrors
];

export const validateCancelAppointment = [
  body('reason').optional().trim().isLength({ max: 500 }).withMessage('Reason must be under 500 characters'),
  handleValidationErrors
];

export const validateCancelAdminAppointment = [
  body('cancelReason')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('El motivo debe tener máximo 500 caracteres'),
  body('reason').optional().trim().isLength({ max: 500 }).withMessage('reason debe tener máximo 500 caracteres'),
  handleValidationErrors
];

export const validateMongoIdParam = [
  param('id').isMongoId().withMessage('Identificador inválido'),
  handleValidationErrors
];

export const validateIdParam = [param('id').isMongoId().withMessage('Identificador inválido'), handleValidationErrors];

export const validateCreateService = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('leaguePoints')
    .optional()
    .isInt({ min: 0, max: 1000 })
    .withMessage('leaguePoints debe ser un entero entre 0 y 1000'),
  handleValidationErrors
];

export const validateUpdateService = [
  param('id').isMongoId().withMessage('Identificador inválido'),
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('leaguePoints')
    .optional()
    .isInt({ min: 0, max: 1000 })
    .withMessage('leaguePoints debe ser un entero entre 0 y 1000'),
  handleValidationErrors
];

export const validateDeleteService = [
  param('id').isMongoId().withMessage('Identificador inválido'),
  handleValidationErrors
];

export const validateUpdateServiceLeaguePoints = [
  param('id').isMongoId().withMessage('Identificador inválido'),
  body('leaguePoints')
    .exists()
    .withMessage('leaguePoints es requerido')
    .isInt({ min: 0, max: 1000 })
    .withMessage('leaguePoints debe ser un entero entre 0 y 1000')
    .toInt(),
  handleValidationErrors
];

export const validateCreateReview = [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('La calificación debe ser un entero entre 1 y 5'),
  body('comment')
    .trim()
    .isLength({ min: 10, max: 500 })
    .withMessage('El comentario debe tener entre 10 y 500 caracteres'),
  body('appointmentId')
    .optional({ nullable: true })
    .isMongoId()
    .withMessage('appointmentId debe ser un identificador válido'),
  handleValidationErrors
];

export const validateReviewStatus = [
  param('id').isMongoId().withMessage('Identificador inválido'),
  body('action').isIn(['approve', 'reject']).withMessage('action debe ser approve o reject'),
  handleValidationErrors
];

export const validateCreateGalleryItem = [
  body('title').trim().notEmpty().isLength({ max: 100 }).withMessage('Title is required (max 100 chars)'),
  body('category').trim().notEmpty().isIn(['todos', 'cortes', 'barba', 'cejas']).withMessage('Category is invalid'),
  body().custom((value, { req }) => {
    if (!req.body.imageUrl && !req.body.imageBase64) {
      throw new Error('imageUrl or imageBase64 is required');
    }
    return true;
  }),
  handleValidationErrors
];

export const validateUpdateGalleryItem = [
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .isLength({ max: 100 })
    .withMessage('title debe tener máximo 100 caracteres'),
  body('category').optional().trim().isIn(['todos', 'cortes', 'barba', 'cejas']).withMessage('Categoría inválida'),
  body('isActive').optional().isBoolean().withMessage('isActive debe ser un booleano'),
  body('order').optional().isInt({ min: 0 }).withMessage('order debe ser un entero no negativo'),
  handleValidationErrors
];

export const validateCreateReward = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('icon').trim().notEmpty().withMessage('Icon is required'),
  body('type').trim().notEmpty().withMessage('Type is required'),
  body('isLoyaltyReward').optional().isBoolean().withMessage('isLoyaltyReward must be a boolean'),
  handleValidationErrors
];

export const validateUpdateReward = [
  param('id').isMongoId().withMessage('Identificador inválido'),
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('description').optional().trim().notEmpty().withMessage('Description cannot be empty'),
  body('isLoyaltyReward').optional().isBoolean().withMessage('isLoyaltyReward must be a boolean'),
  handleValidationErrors
];

export const validateDeleteReward = [
  param('id').isMongoId().withMessage('Identificador inválido'),
  handleValidationErrors
];

export const validateAdminCreateRaffle = [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('El nombre debe tener entre 2 y 80 caracteres'),
  body('description').optional().trim(),
  body('durationMinutes')
    .optional({ checkFalsy: true })
    .isInt({ min: 1, max: 89280 })
    .withMessage('durationMinutes debe ser entre 1 y 89280'),
  body('raffleDate').optional({ checkFalsy: true }).isISO8601().withMessage('raffleDate debe ser una fecha ISO válida'),
  body('isTest').optional().isIn(['true', 'false', true, false]).withMessage('isTest debe ser un booleano'),
  body().custom((value, { req }) => {
    const hasRaffleDate =
      req.body.raffleDate !== undefined && req.body.raffleDate !== null && req.body.raffleDate !== '';
    const hasDuration =
      req.body.durationMinutes !== undefined && req.body.durationMinutes !== null && req.body.durationMinutes !== '';
    if ((hasRaffleDate && hasDuration) || (!hasRaffleDate && !hasDuration)) {
      throw new Error('Debes especificar exactamente uno: raffleDate o durationMinutes');
    }
    return true;
  }),
  handleValidationErrors
];

export const validateAdminUpdateRaffle = [
  param('raffleId').isMongoId().withMessage('raffleId inválido'),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('El nombre debe tener entre 2 y 80 caracteres'),
  body('description').optional().trim(),
  body('raffleDate').optional({ checkFalsy: true }).isISO8601().withMessage('raffleDate debe ser una fecha ISO válida'),
  body('isTest').optional().isIn(['true', 'false', true, false]).withMessage('isTest debe ser un booleano'),
  handleValidationErrors
];

export const validateAdminExtendRaffle = [
  param('raffleId').isMongoId().withMessage('raffleId inválido'),
  body('minutes').isInt({ min: 1, max: 43200 }).withMessage('minutes debe ser entre 1 y 43200'),
  handleValidationErrors
];

export const validateAdminCancelRaffle = [
  param('raffleId').isMongoId().withMessage('raffleId inválido'),
  body('reason').optional().trim(),
  handleValidationErrors
];

export const validateRaffleIdParam = [
  param('raffleId').isMongoId().withMessage('raffleId inválido'),
  handleValidationErrors
];

export const validateAddRosterParticipants = [
  body('userId').optional({ checkFalsy: true }).isMongoId().withMessage('userId inválido'),
  body('names')
    .optional()
    .custom((val) => {
      if (typeof val === 'string' || Array.isArray(val)) return true;
      throw new Error('names debe ser una lista de nombres');
    }),
  body().custom((val, { req }) => {
    const hasUserId = Boolean(req.body.userId);
    const hasNames = Boolean(
      req.body.names && (Array.isArray(req.body.names) ? req.body.names.length > 0 : String(req.body.names).trim())
    );
    if (!hasUserId && !hasNames) {
      throw new Error('Debes proporcionar names o userId');
    }
    return true;
  }),
  handleValidationErrors
];

export const validateUpdateRosterParticipant = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 60 })
    .withMessage('El nombre debe tener entre 2 y 60 caracteres'),
  body('isActive').optional().isIn(['true', 'false', true, false]).withMessage('isActive debe ser un booleano'),
  handleValidationErrors
];

export const validateRosterParticipantId = [
  param('participantId').isMongoId().withMessage('participantId inválido'),
  handleValidationErrors
];

export const validateAddVisit = [
  body('userId').isMongoId().withMessage('Identificador inválido'),
  handleValidationErrors
];

export const validateRevealCard = [
  body('cardIndex').isInt({ min: 0, max: 9 }).withMessage('cardIndex must be an integer between 0 and 9'),
  handleValidationErrors
];

export const validateUseReward = [
  body('rewardId').trim().notEmpty().withMessage('Reward ID is required'),
  handleValidationErrors
];

export const validateSearchUsers = [query('q').optional().trim(), handleValidationErrors];

export const validateFcmToken = [
  body('fcmToken').trim().notEmpty().withMessage('FCM token is required'),
  handleValidationErrors
];

export const validateUpdateAppointmentStatus = [
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(['confirmed', 'completed'])
    .withMessage('Status must be confirmed or completed'),
  handleValidationErrors
];

const validateBirthdayValue = () =>
  body('birthday').custom((value) => {
    if (value === null || value === undefined) return true;
    if (typeof value !== 'object') {
      throw new Error('El cumpleaños debe ser null o incluir mes y día');
    }
    if (!Number.isInteger(value.month) || value.month < 1 || value.month > 12) {
      throw new Error('El mes del cumpleaños debe ser un entero entre 1 y 12');
    }
    if (!Number.isInteger(value.day) || value.day < 1 || value.day > 31) {
      throw new Error('El día del cumpleaños debe ser un entero entre 1 y 31');
    }
    return true;
  });

export const validateBirthday = [validateBirthdayValue(), handleValidationErrors];

export const validateAdminBirthday = [
  param('id').isMongoId().withMessage('Identificador inválido'),
  body('birthday').exists().withMessage('El cumpleaños es requerido'),
  validateBirthdayValue(),
  handleValidationErrors
];

export const validateBirthdayPerk = [
  query('date')
    .optional()
    .isString()
    .withMessage('La fecha debe ser válida y tener el formato YYYY-MM-DD')
    .bail()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('La fecha debe ser válida y tener el formato YYYY-MM-DD')
    .bail()
    .isISO8601({ strict: true })
    .withMessage('La fecha debe ser válida y tener el formato YYYY-MM-DD'),
  handleValidationErrors
];

export const validateQuoteAppointment = [
  query('serviceId').notEmpty().withMessage('Service ID is required'),
  handleValidationErrors
];

export const validateSetActiveTheme = [
  body('themeKey').trim().notEmpty().withMessage('themeKey is required'),
  body('until').optional({ nullable: true }).isISO8601().withMessage('until must be a valid ISO8601 date'),
  handleValidationErrors
];

export const validateCreateThemeSchedule = [
  body('themeKey').trim().notEmpty().withMessage('themeKey is required'),
  body('label').optional().trim(),
  body('startDate')
    .notEmpty()
    .withMessage('startDate is required')
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('startDate must be in YYYY-MM-DD format'),
  body('endDate')
    .notEmpty()
    .withMessage('endDate is required')
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('endDate must be in YYYY-MM-DD format'),
  handleValidationErrors
];

export const validateCreateSuggestedSchedules = [
  body('year')
    .notEmpty()
    .withMessage('year is required')
    .isInt()
    .withMessage('year must be an integer')
    .custom((val) => {
      const currentYear = new Date().getFullYear();
      const num = Number(val);
      if (num < currentYear || num > currentYear + 1) {
        throw new Error(`year must be between ${currentYear} and ${currentYear + 1}`);
      }
      return true;
    }),
  handleValidationErrors
];

export const validateThemeScheduleId = [
  param('id').isMongoId().withMessage('Invalid schedule ID'),
  handleValidationErrors
];

export const validateAdminAppointmentsQuery = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  query('status').optional().isIn(['pending', 'confirmed', 'completed', 'cancelled']),
  query('date')
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/),
  query('q').optional().trim().isLength({ max: 60 }),
  query('sort').optional().isIn(['recent', 'time_asc', 'date_desc']),
  handleValidationErrors
];

export const validateListClients = [
  query('q').optional().trim().isLength({ max: 60 }).withMessage('q must be at most 60 characters'),
  query('status')
    .optional()
    .isIn(['all', 'active', 'blocked'])
    .withMessage('status must be one of all, active, blocked'),
  query('sort')
    .optional()
    .isIn(['recent', 'name', 'code', 'visits'])
    .withMessage('sort must be one of recent, name, code, visits'),
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit must be an integer between 1 and 50'),
  handleValidationErrors
];

export const validateUserId = [param('userId').isMongoId().withMessage('Invalid userId'), handleValidationErrors];

export const validateSetClientStatus = [
  param('userId').isMongoId().withMessage('Invalid userId'),
  body('isActive').isBoolean().withMessage('isActive must be a boolean'),
  handleValidationErrors
];

export const validateAddLeaguePoints = [
  body('userId').isMongoId().withMessage('userId debe ser un MongoId válido'),
  body('source').optional().isIn(['manual', 'product']).withMessage('source debe ser manual o product'),
  body('points')
    .if(body('source').not().equals('product'))
    .isInt({ min: -500, max: 500 })
    .withMessage('points debe ser un entero entre -500 y 500')
    .custom((val) => val !== 0)
    .withMessage('points no puede ser 0'),
  body('productId')
    .if(body('source').equals('product'))
    .notEmpty()
    .withMessage('productId es requerido cuando source es product')
    .isMongoId()
    .withMessage('productId debe ser un MongoId válido'),
  body('reason')
    .if(body('source').not().equals('product'))
    .trim()
    .isLength({ min: 3, max: 120 })
    .withMessage('reason es obligatorio (3-120 caracteres) para source manual'),
  handleValidationErrors
];

export const validateGetMyLeagueEntries = [
  query('season')
    .optional()
    .matches(/^\d{4}-\d{2}$/)
    .withMessage('season debe tener formato YYYY-MM'),
  query('page').optional().isInt({ min: 1 }).withMessage('page debe ser un entero positivo'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit debe ser entre 1 y 50'),
  handleValidationErrors
];

export const validateAdminLeagueStandings = [
  query('season')
    .optional()
    .matches(/^\d{4}-(0[1-9]|1[0-2])$/)
    .withMessage('season debe tener formato YYYY-MM'),
  query('q').optional().trim().isLength({ max: 60 }),
  query('page').optional().isInt({ min: 1 }).withMessage('page debe ser un entero positivo'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit debe ser entre 1 y 50'),
  handleValidationErrors
];

export const validateAdminLeagueEntries = [
  query('season')
    .optional()
    .matches(/^\d{4}-(0[1-9]|1[0-2])$/)
    .withMessage('season debe tener formato YYYY-MM'),
  query('userId').optional().isMongoId().withMessage('userId debe ser un MongoId válido'),
  query('page').optional().isInt({ min: 1 }).withMessage('page debe ser un entero positivo'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit debe ser entre 1 y 50'),
  handleValidationErrors
];

export const validateCreateLeagueProduct = [
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('name debe tener entre 2 y 60 caracteres'),
  body('description').optional().trim().isLength({ max: 200 }).withMessage('description máximo 200 caracteres'),
  body('price').isInt({ min: 0 }).withMessage('price debe ser un entero mayor o igual a 0'),
  body('points').isInt({ min: 1, max: 1000 }).withMessage('points debe ser un entero entre 1 y 1000'),
  body('order').optional().isInt().withMessage('order debe ser un entero'),
  body('isActive').optional().isBoolean().withMessage('isActive debe ser un booleano'),
  handleValidationErrors
];

export const validateUpdateLeagueProduct = [
  param('id').isMongoId().withMessage('id debe ser un MongoId válido'),
  body('name').optional().trim().isLength({ min: 2, max: 60 }).withMessage('name debe tener entre 2 y 60 caracteres'),
  body('description').optional().trim().isLength({ max: 200 }).withMessage('description máximo 200 caracteres'),
  body('price').optional().isInt({ min: 0 }).withMessage('price debe ser un entero mayor o igual a 0'),
  body('points').optional().isInt({ min: 1, max: 1000 }).withMessage('points debe ser un entero entre 1 y 1000'),
  body('order').optional().isInt().withMessage('order debe ser un entero'),
  body('isActive').optional().isBoolean().withMessage('isActive debe ser un booleano'),
  body('removeImage').optional().isBoolean().withMessage('removeImage debe ser un booleano'),
  handleValidationErrors
];

export const validateSetProductActive = [
  param('id').isMongoId().withMessage('id debe ser un MongoId válido'),
  body('isActive').isBoolean().withMessage('isActive debe ser un booleano'),
  handleValidationErrors
];

export const validateSeasonParam = [
  param('season')
    .matches(/^\d{4}-(0[1-9]|1[0-2])$/)
    .withMessage('season debe tener formato YYYY-MM'),
  handleValidationErrors
];

export const validateSetSeasonPrizes = [
  param('season')
    .matches(/^\d{4}-(0[1-9]|1[0-2])$/)
    .withMessage('season debe tener formato YYYY-MM'),
  body('prizes').isArray({ min: 1, max: 3 }).withMessage('prizes debe ser un arreglo de 1 a 3 elementos'),
  body('prizes.*.position').isIn([1, 2, 3]).withMessage('position debe ser 1, 2 o 3'),
  body('prizes.*.title').trim().isLength({ min: 2, max: 60 }).withMessage('title debe tener entre 2 y 60 caracteres'),
  body('prizes.*.description')
    .optional()
    .trim()
    .isLength({ max: 160 })
    .withMessage('description máximo 160 caracteres'),
  handleValidationErrors
];

export const validateCloseSeason = [
  param('season')
    .matches(/^\d{4}-(0[1-9]|1[0-2])$/)
    .withMessage('season debe tener formato YYYY-MM'),
  body('force').optional().isBoolean().withMessage('force debe ser un booleano'),
  handleValidationErrors
];
