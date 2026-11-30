import { jest } from '@jest/globals';
import mongoose from 'mongoose';
import request from 'supertest';
import { repos, useCases } from '../../../src/shared/infrastructure/container.js';
import { ApiResponse } from '../../../src/shared/domain/ApiResponse.js';
import JwtService from '../../../src/shared/infrastructure/jwt/JwtService.js';

afterEach(() => jest.restoreAllMocks());

it('sirve lista, resumen, detalle, búsqueda y edición de cumpleaños con el prefijo del frontend', async () => {
  const userId = '507f1f77bcf86cd799439011';
  const adminId = '507f1f77bcf86cd799439012';
  const birthday = { month: 10, day: 5 };
  const detail = jest.fn().mockResolvedValue({ user: { _id: userId } });
  const setBirthday = jest.fn().mockResolvedValue({ birthday });
  jest.spyOn(repos.user(), 'findById').mockResolvedValue({ isActive: true });
  jest.spyOn(useCases.auth, 'listClients').mockReturnValue({
    execute: jest.fn().mockResolvedValue(ApiResponse.paginated([], 1, 20, 0))
  });
  jest.spyOn(useCases.auth, 'getClientsSummary').mockReturnValue({
    execute: jest.fn().mockResolvedValue({ totalClients: 0 })
  });
  jest.spyOn(useCases.auth, 'getClientDetail').mockReturnValue({ execute: detail });
  jest.spyOn(useCases.auth, 'setBirthday').mockReturnValue({ execute: setBirthday });
  jest.spyOn(useCases.auth, 'searchUsers').mockReturnValue({ execute: jest.fn().mockResolvedValue([]) });

  const { default: app } = await import('../../../src/app.js');
  jest.replaceProperty(mongoose.connection, '_readyState', 1);
  const token = JwtService.generateAccessToken({ id: adminId, role: 'admin' });
  const api = request(app);
  const authorize = (req) => req.set('Authorization', `Bearer ${token}`);
  const clients = '/api/v1/auth/admin/users';

  await authorize(api.get(clients)).expect(200);
  await authorize(api.get(`${clients}/summary`)).expect(200);
  expect(detail).not.toHaveBeenCalled();
  await authorize(api.get(`${clients}/${userId}`)).expect(200);
  expect(detail).toHaveBeenCalledWith(userId);
  await authorize(api.get('/api/v1/auth/users/search?q=Ana')).expect(200);
  await authorize(api.patch(`${clients}/${userId}/birthday`))
    .send({ birthday })
    .expect(200);
  expect(setBirthday).toHaveBeenCalledWith(userId, birthday, { isAdmin: true });
});
