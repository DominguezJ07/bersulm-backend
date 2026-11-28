import { jest } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';
import env from '../../src/config/env.js';
import { RosterParticipantModel } from '../../src/domains/raffles/infrastructure/RosterParticipantModel.js';

const testUri = process.env.MONGODB_URI_TEST?.trim();
const describeIntegration = testUri ? describe : describe.skip;
if (!testUri) process.stdout.write('Define MONGODB_URI_TEST para correr los tests de integración\n');

describeIntegration('API con MongoDB de prueba', () => {
  let app;

  beforeAll(async () => {
    if (testUri === env.MONGODB_URI.trim()) {
      throw new Error('MONGODB_URI_TEST debe apuntar a una base distinta de MONGODB_URI');
    }

    jest.spyOn(RosterParticipantModel, 'syncIndexes').mockResolvedValue([]);
    ({ default: app } = await import('../../src/app.js'));
    await mongoose.connect(testUri, { autoCreate: false, autoIndex: false, serverSelectionTimeoutMS: 5000 });
  }, 10_000);

  afterAll(async () => {
    jest.restoreAllMocks();
    await mongoose.disconnect();
  });

  it('devuelve 200 y db connected en GET /api/v1/health', async () => {
    const res = await request(app).get('/api/v1/health').expect(200);
    expect(res.body).toEqual({ status: 'ok', db: 'connected', timestamp: expect.any(String) });
  });

  it.each(['/api/v1/services', '/api/v1/gallery'])('devuelve 200 y una lista en GET %s', async (path) => {
    const res = await request(app).get(path).expect(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});
