import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import pinoHttp from 'pino-http';
import rateLimit from 'express-rate-limit';
import { sanitize } from './shared/middlewares/sanitize.js';
import hpp from 'hpp';

import authRoutes from './domains/auth/infrastructure/auth.routes.js';
import serviceRoutes from './domains/services/infrastructure/service.routes.js';
import appointmentRoutes from './domains/appointments/infrastructure/appointment.routes.js';
import galleryRoutes from './domains/gallery/infrastructure/gallery.routes.js';
import rewardRoutes from './domains/rewards/infrastructure/reward.routes.js';
import raffleRoutes from './domains/raffles/infrastructure/raffle.routes.js';
import loyaltyRoutes from './domains/loyalty/infrastructure/loyalty.routes.js';
import reviewRoutes from './domains/reviews/infrastructure/review.routes.js';
import appearanceRoutes from './domains/appearance/infrastructure/appearance.routes.js';
import leagueRoutes from './domains/league/infrastructure/league.routes.js';
import notificationRoutes from './domains/notifications/infrastructure/notifications.routes.js';
import swaggerUi from 'swagger-ui-express';
import swaggerSpec from './config/swagger.js';

import { errorHandler } from './shared/middlewares/errorHandler.js';
import { requestId } from './shared/middlewares/requestId.js';
import env from './config/env.js';
import mongoose from 'mongoose';

const app = express();

app.set('trust proxy', env.TRUST_PROXY);

app.use(requestId);

app.use(helmet());
app.use(compression());

const allowedOrigins = (env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
app.use(cors({ origin: allowedOrigins, credentials: true }));

app.use(
  pinoHttp({
    quietReqLogger: true,
    autoLogging: {
      ignore: (req) => req.url === '/api/v1/health'
    }
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use(sanitize);
app.use(
  hpp({
    whitelist: ['date', 'category', 'type', 'status', 'page', 'limit', 'sort', 'q']
  })
);

app.get('/api/v1/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/v1', (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      message: 'Service temporarily unavailable. Database not connected.'
    });
  }
  next();
});

const isProduction = env.NODE_ENV === 'production';

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProduction ? 600 : 1000,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) =>
    (req.method === 'GET' || req.method === 'HEAD') && /^\/league\/products\/[a-f\d]{24}\/image\/?$/i.test(req.path),
  message: { success: false, message: 'Demasiadas solicitudes, por favor intenta más tarde' }
});

const authLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Demasiadas solicitudes. Intenta en unos minutos.' }
});

app.use('/api/v1/', apiLimiter);
app.use('/api/v1/auth/login', authLimiter);
app.use('/api/v1/auth/register', authLimiter);

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/services', serviceRoutes);
app.use('/api/v1/appointments', appointmentRoutes);
app.use('/api/v1/gallery', galleryRoutes);
app.use('/api/v1/rewards', rewardRoutes);
app.use('/api/v1/raffles', raffleRoutes);
app.use('/api/v1/loyalty', loyaltyRoutes);
app.use('/api/v1/reviews', reviewRoutes);
app.use('/api/v1/appearance', appearanceRoutes);
app.use('/api/v1/league', leagueRoutes);
app.use('/api/v1/notifications', notificationRoutes);

if (!isProduction) {
  app.use('/api/v1/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

app.use(errorHandler);

export default app;
