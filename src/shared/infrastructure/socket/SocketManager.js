import { Server } from 'socket.io';
import pino from 'pino';
import env from '../../../config/env.js';
import JwtService from '../jwt/JwtService.js';
import { maskWinnerName } from '../../../domains/raffles/domain/RaffleRules.js';

const logger = pino({ name: 'socket' });

let io = null;

const getAppointmentPayloads = (appointment, forcedStatus) => {
  const _id = appointment._id?.toString() || appointment.id?.toString();
  const date = appointment.date;
  const time = appointment.time;
  const status = forcedStatus || appointment.status || 'pending';

  const serviceName =
    (typeof appointment.serviceId === 'object' && appointment.serviceId?.name) || appointment.serviceName || 'Servicio';

  const clientName =
    (typeof appointment.userId === 'object' && appointment.userId?.name) || appointment.clientName || 'Cliente';

  const userId =
    (typeof appointment.userId === 'object' && appointment.userId?._id?.toString()) ||
    appointment.userId?.toString() ||
    null;

  const adminPayload = { _id, date, time, status, serviceName, clientName };
  const userPayload = { _id, date, time, status, serviceName };

  return { userId, adminPayload, userPayload };
};

export const initSocketServer = (httpServer) => {
  const allowedOrigins = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true
    },
    pingTimeout: 60000,
    pingInterval: 25000
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next();
    }

    try {
      const decoded = JwtService.verifyAccessToken(token);
      socket.data.user = {
        id: decoded.id || decoded._id || decoded.sub,
        role: decoded.role
      };
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.join('global');

    if (socket.data.user) {
      const { id, role } = socket.data.user;
      if (id) {
        socket.join(`user:${id}`);
      }
      if (role === 'admin') {
        socket.join('admins');
      }
    }

    socket.on('disconnect', () => {
      socket.leave('global');
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
};

export const closeSocketServer = () => {
  if (io) {
    return new Promise((resolve) => {
      io.close(() => {
        io = null;
        resolve();
      });
    });
  }
  return Promise.resolve();
};

export const notifyNewAppointment = (appointment) => {
  if (!io || !appointment) return;
  const { userId, adminPayload, userPayload } = getAppointmentPayloads(appointment, appointment.status || 'pending');
  io.to('admins').emit('appointment:created', adminPayload);
  if (userId) {
    io.to(`user:${userId}`).emit('appointment:created', userPayload);
  }
};

export const notifyCancelledAppointment = (appointment) => {
  if (!io || !appointment) return;
  const { userId, adminPayload, userPayload } = getAppointmentPayloads(appointment, 'cancelled');
  io.to('admins').emit('appointment:cancelled', adminPayload);
  if (userId) {
    io.to(`user:${userId}`).emit('appointment:cancelled', userPayload);
  }
};

export const notifyAppointmentConfirmed = (appointment) => {
  if (!io || !appointment) return;
  const { userId, adminPayload, userPayload } = getAppointmentPayloads(appointment, 'confirmed');
  io.to('admins').emit('appointment:confirmed', adminPayload);
  if (userId) {
    io.to(`user:${userId}`).emit('appointment:confirmed', userPayload);
  }
};

export const notifyAppointmentCompleted = (appointment) => {
  if (!io || !appointment) return;
  const { userId, adminPayload, userPayload } = getAppointmentPayloads(appointment, 'completed');
  io.to('admins').emit('appointment:completed', adminPayload);
  if (userId) {
    io.to(`user:${userId}`).emit('appointment:completed', userPayload);
  }
};

export const notifyAppointmentCancelledByAdmin = (appointment) => {
  if (!io || !appointment) return;
  const { userId, adminPayload, userPayload } = getAppointmentPayloads(appointment, 'cancelled');
  io.to('admins').emit('appointment:cancelled-by-admin', adminPayload);
  if (userId) {
    io.to(`user:${userId}`).emit('appointment:cancelled-by-admin', userPayload);
  }
};

export const notifyRaffleUpdate = (raffle) => {
  if (!io || !raffle || raffle.isTest) return;
  const raffleId = raffle._id?.toString() || raffle.id || raffle._id;
  io.to('global').emit('raffle:updated', { raffleId });
};

export const notifyRaffleWinner = (raffle) => {
  if (!io || !raffle || raffle.isTest) return;
  const raffleId = raffle._id?.toString() || raffle.id || raffle._id;
  const prizeName = raffle.prize?.name || '';
  const memberCode = raffle.winner?.memberCode;
  const winnerDisplayName = maskWinnerName(raffle.winner?.name) + (memberCode ? ` · ${memberCode}` : '');

  io.to('global').emit('raffle:winner', { raffleId, prizeName, winnerDisplayName });

  const userId = raffle.winner?.userId?.toString() || raffle.winnerId?.toString();
  if (userId) {
    io.to(`user:${userId}`).emit('raffle:you-won', { raffleId, prizeName });
  }
};

export const notifyLoyaltyUpdate = (card) => {
  if (io && card?.userId) {
    io.to(`user:${card.userId}`).emit('loyalty:updated', card);
  }
};

export const notifyAppearanceUpdated = (data) => {
  const key = data?.key;
  if (io) io.to('global').emit('appearance:updated', { key });
  logger.info({ key }, 'appearance updated');
};

export const notifyLeagueUpdate = (userId, { season, points }) => {
  if (io && userId) {
    io.to(`user:${userId}`).emit('league:updated', { season, points });
  }
};
