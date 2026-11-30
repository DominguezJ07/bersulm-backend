import { jest } from '@jest/globals';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../../../src/app.js';
import { UserModel } from '../../../src/domains/auth/infrastructure/UserModel.js';
import { repos } from '../../../src/shared/infrastructure/container.js';
import FirebaseService from '../../../src/shared/infrastructure/firebase/FirebaseService.js';
import JwtService from '../../../src/shared/infrastructure/jwt/JwtService.js';

const adminId = '507f1f77bcf86cd799439011';
const notificationsPath = '/api/v1/notifications/test';
const registrationPath = '/api/v1/auth/fcm-token';
const authorization = (role = 'admin') => `Bearer ${JwtService.generateAccessToken({ id: adminId, role })}`;

beforeEach(() => {
  jest.replaceProperty(mongoose.connection, '_readyState', 1);
  jest.spyOn(repos.user(), 'findById').mockResolvedValue({ isActive: true });
});

afterEach(() => jest.restoreAllMocks());

it('requiere una sesión de administrador', async () => {
  const send = jest.spyOn(FirebaseService, 'sendMulticast');

  await request(app).post(notificationsPath).expect(401);
  await request(app).post(notificationsPath).set('Authorization', authorization('client')).expect(403);
  expect(send).not.toHaveBeenCalled();
});

it('envía solo a los tokens del administrador y elimina los rechazados permanentemente', async () => {
  const tokens = ['válido', 'baja', 'inválido', 'temporal'];
  const codes = [
    'messaging/registration-token-not-registered',
    'messaging/invalid-argument',
    'messaging/server-unavailable'
  ];
  const find = jest.spyOn(UserModel.collection, 'findOne').mockResolvedValue({ fcmTokens: tokens });
  const remove = jest.spyOn(UserModel.collection, 'updateOne').mockResolvedValue({ modifiedCount: 1 });
  const send = jest.fn().mockResolvedValue({
    successCount: 1,
    failureCount: 3,
    responses: [{ success: true }, ...codes.map((code) => ({ success: false, error: { code } }))]
  });
  jest.spyOn(FirebaseService, 'initialize').mockResolvedValue({
    admin: { messaging: () => ({ sendEachForMulticast: send }) }
  });

  const response = await request(app).post(notificationsPath).set('Authorization', authorization()).expect(200);

  expect(find.mock.calls[0][0]._id.toString()).toBe(adminId);
  expect(find.mock.calls[0][1].projection).toEqual({ fcmTokens: 1, _id: 0 });
  expect(send).toHaveBeenCalledWith(expect.objectContaining({ tokens }));
  expect(response.body.data).toEqual({ tokens: 4, sent: 1, failed: 3, errors: codes });
  const [filter, update] = remove.mock.calls[0];
  expect(filter._id.toString()).toBe(adminId);
  expect(update.$pull).toEqual({ fcmTokens: { $in: ['baja', 'inválido'] } });
});

it('informa un fallo de lote sin eliminar tokens', async () => {
  jest.spyOn(UserModel.collection, 'findOne').mockResolvedValue({ fcmTokens: ['token1', 'token2'] });
  const remove = jest.spyOn(UserModel.collection, 'updateOne');
  const code = 'messaging/invalid-argument';
  const send = jest.fn().mockRejectedValue(Object.assign(new Error('Falló el lote'), { code }));
  jest.spyOn(FirebaseService, 'initialize').mockResolvedValue({
    admin: { messaging: () => ({ sendEachForMulticast: send }) }
  });

  const response = await request(app).post(notificationsPath).set('Authorization', authorization()).expect(200);
  expect(response.body.data).toEqual({ tokens: 2, sent: 0, failed: 2, errors: [code] });
  expect(remove).not.toHaveBeenCalled();
});

it('acepta el registro del frontend y usa $addToSet al recibir el mismo token dos veces', async () => {
  const registered = new Set();
  const save = jest.spyOn(UserModel.collection, 'findOneAndUpdate').mockImplementation(async (_filter, update) => {
    registered.add(update.$addToSet.fcmTokens);
    return { _id: adminId, role: 'admin', fcmTokens: [...registered] };
  });

  for (const fcmToken of [' dispositivo-prueba ', 'dispositivo-prueba']) {
    await request(app).post(registrationPath).set('Authorization', authorization()).send({ fcmToken }).expect(200);
  }

  expect(save).toHaveBeenCalledTimes(2);
  for (const [filter, update] of save.mock.calls) {
    expect(filter._id.toString()).toBe(adminId);
    expect(update.$addToSet).toEqual({ fcmTokens: 'dispositivo-prueba' });
  }
  expect([...registered]).toEqual(['dispositivo-prueba']);
});
