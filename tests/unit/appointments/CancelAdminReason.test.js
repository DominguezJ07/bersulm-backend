import { jest } from '@jest/globals';
import express from 'express';
import request from 'supertest';
import routes from '../../../src/domains/appointments/infrastructure/appointment.routes.js';
import { AppointmentModel } from '../../../src/domains/appointments/infrastructure/AppointmentModel.js';
import { UserModel } from '../../../src/domains/auth/infrastructure/UserModel.js';
import { repos } from '../../../src/shared/infrastructure/container.js';
import FirebaseService from '../../../src/shared/infrastructure/firebase/FirebaseService.js';
import JwtService from '../../../src/shared/infrastructure/jwt/JwtService.js';
import { initSocketServer } from '../../../src/shared/infrastructure/socket/SocketManager.js';

afterEach(() => jest.restoreAllMocks());

it('conserva cancelReason al cancelar, consultar el historial y notificar al cliente', async () => {
  const appointmentId = '507f1f77bcf86cd799439011';
  const userId = '507f1f77bcf86cd799439012';
  const adminId = '507f1f77bcf86cd799439013';
  const cancelReason = 'La barbería estará cerrada';
  let stored = { _id: appointmentId, userId, status: 'confirmed', date: '2026-12-05', time: '13:00' };
  jest.spyOn(repos.user(), 'findById').mockResolvedValue({ isActive: true });
  jest.spyOn(UserModel, 'findById').mockReturnValue({
    select: () => ({ lean: async () => ({ fcmTokens: ['test-token'] }) })
  });
  const sendPush = jest.spyOn(FirebaseService, 'sendMulticast').mockResolvedValue({ success: 1 });
  const emitToClient = jest.fn();
  const io = initSocketServer({});
  jest.spyOn(io, 'to').mockImplementation((room) => ({
    emit: room === `user:${userId}` ? emitToClient : jest.fn()
  }));
  jest.spyOn(AppointmentModel, 'findById').mockReturnValue({ lean: async () => stored });
  const update = jest.spyOn(AppointmentModel, 'findOneAndUpdate').mockImplementation((_filter, change) => {
    stored = { ...stored, ...change.$set };
    return { populate: jest.fn().mockReturnThis(), lean: async () => stored };
  });
  jest.spyOn(AppointmentModel, 'find').mockReturnValue({
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    populate: jest.fn().mockReturnThis(),
    lean: async () => [stored]
  });
  jest.spyOn(AppointmentModel, 'countDocuments').mockResolvedValue(1);

  const app = express();
  app.use(express.json());
  app.use('/appointments', routes);
  const admin = JwtService.generateAccessToken({ id: adminId, role: 'admin' });
  const client = JwtService.generateAccessToken({ id: userId, role: 'client' });

  await request(app)
    .patch(`/appointments/${appointmentId}/cancel-admin`)
    .set('Authorization', `Bearer ${admin}`)
    .send({ cancelReason })
    .expect(200);
  expect(update).toHaveBeenCalledWith(
    { _id: appointmentId, status: 'confirmed' },
    { $set: { status: 'cancelled', cancelledAt: expect.any(Date), cancelReason } },
    expect.any(Object)
  );
  expect(emitToClient).toHaveBeenCalledWith(
    'appointment:cancelled-by-admin',
    expect.objectContaining({ status: 'cancelled', cancelReason })
  );
  expect(sendPush).toHaveBeenCalledWith(
    ['test-token'],
    expect.objectContaining({
      body: `Tu cita del 2026-12-05 a las 13:00 fue cancelada: ${cancelReason}`,
      data: expect.objectContaining({ cancelReason })
    })
  );

  const history = await request(app).get('/appointments/user').set('Authorization', `Bearer ${client}`).expect(200);
  expect(history.body.data).toEqual([expect.objectContaining({ status: 'cancelled', cancelReason })]);
});
