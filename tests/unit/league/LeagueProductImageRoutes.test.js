import { jest } from '@jest/globals';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../../../src/app.js';
import { LeagueProductModel } from '../../../src/domains/league/infrastructure/LeagueProductModel.js';
import { repos, services } from '../../../src/shared/infrastructure/container.js';
import JwtService from '../../../src/shared/infrastructure/jwt/JwtService.js';

const productId = '507f1f77bcf86cd799439011';
const adminId = '507f1f77bcf86cd799439012';
const updatedAt = new Date('2026-11-27T15:00:00Z');
const product = { _id: productId, name: 'Pomada', updatedAt, hasImage: true, isActive: true };
const imagePath = `/api/v1/league/products/${productId}/image`;
const expectedUrl = `${imagePath}?v=${updatedAt.getTime()}`;
const image = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);
const dataUrl = `data:image/png;base64,${image.toString('base64')}`;
const adminHeader = () => `Bearer ${JwtService.generateAccessToken({ id: adminId, role: 'admin' })}`;

beforeEach(() => {
  jest.replaceProperty(mongoose.connection, '_readyState', 1);
  jest.spyOn(repos.user(), 'findById').mockResolvedValue({ isActive: true });
});

afterEach(() => jest.restoreAllMocks());

it('excluye las imágenes en ambas consultas y devuelve solo URLs versionadas', async () => {
  const withoutImage = { ...product, _id: '507f1f77bcf86cd799439013', hasImage: false };
  const queries = jest.spyOn(LeagueProductModel.collection, 'find').mockImplementation(() => ({
    toArray: async () => [product, withoutImage]
  }));

  const publicList = await request(app).get('/api/v1/league/products').expect(200);
  const adminList = await request(app)
    .get('/api/v1/league/admin/products')
    .set('Authorization', adminHeader())
    .expect(200);

  for (const response of [publicList, adminList]) {
    expect(response.text).not.toContain('data:image');
    expect(response.body.data.map(({ imageUrl }) => imageUrl)).toEqual([expectedUrl, null]);
    expect(response.body.data[0]).not.toHaveProperty('hasImage');
    expect(response.body.data[0]).not.toHaveProperty('image');
  }
  expect(queries.mock.calls.map(([filter]) => filter)).toEqual([{ isActive: true }, {}]);
  for (const [, { projection }] of queries.mock.calls) {
    expect(projection).toHaveProperty('hasImage.$or');
    expect(Object.keys(projection)).not.toContain('image');
    expect(Object.keys(projection)).not.toContain('imageUrl');
  }
});

it('sirve la imagen binaria con tipo, caché y ETag y omite el limitador', async () => {
  const find = jest.spyOn(LeagueProductModel.collection, 'findOne').mockResolvedValue({ imageUrl: dataUrl });

  const response = await request(app)
    .get(`${imagePath}?v=${updatedAt.getTime()}`)
    .expect('Content-Type', 'image/png')
    .expect('Cache-Control', 'public, max-age=86400')
    .expect(200);

  expect(response.body).toEqual(image);
  expect(response.headers.etag).toMatch(/^"[a-f0-9]{24}"$/);
  expect(response.headers['ratelimit-limit']).toBeUndefined();
  expect(find.mock.calls[0][1].projection).toEqual({ imageUrl: 1, 'image.url': 1, _id: 0 });
  await request(app).get(imagePath).set('If-None-Match', response.headers.etag).expect(304);
});

it('admite imágenes antiguas guardadas en image.url, redirige Cloudinary y devuelve 404 sin imagen', async () => {
  const location = 'https://res.cloudinary.com/bersulm/image/upload/v1/league/pomada.png';
  jest
    .spyOn(LeagueProductModel.collection, 'findOne')
    .mockResolvedValueOnce({ image: { url: dataUrl } })
    .mockResolvedValueOnce({ imageUrl: location })
    .mockResolvedValueOnce({ imageUrl: null });

  await request(app).get(imagePath).expect('Content-Type', 'image/png').expect(200);
  await request(app).get(imagePath).expect('Location', location).expect(302);
  await request(app).get(imagePath).expect(404);
});

it('devuelve URLs en crear, editar y desactivar y el PATCH escribe solo el estado', async () => {
  jest.spyOn(services, 'imageStorage').mockReturnValue({
    upload: jest.fn().mockResolvedValue({ url: dataUrl, publicId: null }),
    delete: jest.fn()
  });
  jest.spyOn(LeagueProductModel, 'create').mockResolvedValue({
    toObject: () => ({ ...product, hasImage: undefined, imageUrl: dataUrl, image: { url: dataUrl } })
  });
  const find = jest.spyOn(LeagueProductModel.collection, 'findOne').mockResolvedValue({ _id: productId });
  const update = jest.spyOn(LeagueProductModel.collection, 'findOneAndUpdate').mockResolvedValue(product);
  const adminProducts = '/api/v1/league/admin/products';

  const created = await request(app)
    .post(adminProducts)
    .set('Authorization', adminHeader())
    .field('name', product.name)
    .field('price', '10000')
    .field('points', '10')
    .attach('image', image, { filename: 'pomada.png', contentType: 'image/png' })
    .expect(201);
  const edited = await request(app)
    .put(`${adminProducts}/${productId}`)
    .set('Authorization', adminHeader())
    .send({ name: 'Pomada nueva' })
    .expect(200);
  const deactivated = await request(app)
    .patch(`${adminProducts}/${productId}/active`)
    .set('Authorization', adminHeader())
    .send({ isActive: false, name: 'Este campo se ignora' })
    .expect(200);

  for (const response of [created, edited, deactivated]) {
    expect(response.text).not.toContain('data:image');
    expect(response.body.data.imageUrl).toBe(expectedUrl);
    expect(response.body.data).not.toHaveProperty('image');
  }
  expect(find).toHaveBeenCalledTimes(1);
  expect(update.mock.calls[1][1].$set).toEqual({ isActive: false, updatedAt: expect.any(Date) });
  expect(update.mock.calls[1][2].projection).toHaveProperty('hasImage.$or');
});
