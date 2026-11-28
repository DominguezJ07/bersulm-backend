import { jest } from '@jest/globals';
import express from 'express';
import request from 'supertest';
import { LeagueSeasonModel } from '../../../src/domains/league/infrastructure/LeagueSeasonModel.js';
import { LeagueStandingModel } from '../../../src/domains/league/infrastructure/LeagueStandingModel.js';
import { currentSeason } from '../../../src/domains/league/domain/LeagueRules.js';
import JwtService from '../../../src/shared/infrastructure/jwt/JwtService.js';

const userId = '507f1f77bcf86cd799439011';
const winnerId = '507f1f77bcf86cd799439012';
let app;
let userRepository;

beforeAll(async () => {
  const { default: routes } = await import('../../../src/domains/league/infrastructure/league.routes.js');
  const { repos } = await import('../../../src/shared/infrastructure/container.js');
  userRepository = repos.user();
  app = express();
  app.use(express.json());
  app.use('/league', routes);
});

afterEach(() => jest.restoreAllMocks());

it.each(['actual', 'anterior'])(
  'una cuenta sin puntos puede consultar la Liga con una temporada %s cerrada',
  async (period) => {
    const current = currentSeason();
    const season = period === 'actual' ? current : '2020-10';
    const closed = {
      season,
      status: 'closed',
      winners: [null, { position: 1, userId: winnerId, name: 'Carlos Gómez', memberCode: 'BS012', points: 200 }]
    };

    jest.spyOn(LeagueStandingModel, 'aggregate').mockResolvedValue([]);
    const findStanding = jest.spyOn(LeagueStandingModel, 'findOne').mockReturnValue({
      lean: jest.fn().mockResolvedValue(null)
    });
    jest.spyOn(LeagueSeasonModel, 'findOne').mockImplementation((filter) => {
      const result = filter.season === season || filter.status === 'closed' ? closed : null;
      return { lean: async () => result, sort: () => ({ lean: async () => result }) };
    });
    jest.spyOn(LeagueSeasonModel, 'findOneAndUpdate').mockReturnValue({
      lean: jest.fn().mockResolvedValue({ season: current, status: 'open', winners: [] })
    });

    const authorization = `Bearer ${JwtService.generateAccessToken({ id: userId, role: 'client' })}`;
    const [active, last] = await Promise.all([
      request(app).get('/league/current').set('Authorization', authorization),
      request(app).get('/league/seasons/last').set('Authorization', authorization)
    ]);

    expect(findStanding).toHaveBeenCalledWith({ season: current, userId });
    expect(active.status).toBe(200);
    expect(active.body.data).toMatchObject({
      season: current,
      status: period === 'actual' ? 'closed' : 'open',
      me: { position: null, points: 0 }
    });
    expect(last.status).toBe(200);
    expect(last.body.data.winners).toEqual([
      { position: 1, userId: winnerId, displayName: 'Carlos G.', memberCode: 'BS012', points: 200 }
    ]);
  }
);

it('consulta la temporada creada por otra petición cuando el upsert devuelve 11000', async () => {
  const season = currentSeason();
  const created = { season, status: 'open', prizes: [] };
  jest.spyOn(LeagueStandingModel, 'aggregate').mockResolvedValue([]);
  jest.spyOn(LeagueStandingModel, 'findOne').mockReturnValue({ lean: async () => null });
  const findSeason = jest
    .spyOn(LeagueSeasonModel, 'findOne')
    .mockReturnValueOnce({ lean: async () => null })
    .mockReturnValueOnce({ lean: async () => created });
  jest.spyOn(LeagueSeasonModel, 'findOneAndUpdate').mockReturnValue({
    lean: jest.fn().mockRejectedValue(Object.assign(new Error('Clave duplicada'), { code: 11000 }))
  });

  const authorization = `Bearer ${JwtService.generateAccessToken({ id: userId, role: 'client' })}`;
  const response = await request(app).get('/league/current').set('Authorization', authorization).expect(200);

  expect(findSeason).toHaveBeenCalledTimes(2);
  expect(response.body.data).toMatchObject({ season, status: 'open', me: { position: null, points: 0 } });
});

it('solo un admin reabre una temporada cerrada y al volver a cerrarla se calculan los ganadores', async () => {
  const season = '2020-10';
  const adminId = '507f1f77bcf86cd799439013';
  let stored = {
    season,
    status: 'closed',
    winners: [{ position: 1, userId, name: 'Ganador anterior', points: 10 }],
    closedAt: new Date('2020-11-01T05:00:00Z')
  };
  jest.spyOn(userRepository, 'findById').mockImplementation(async (id) => ({
    _id: id,
    isActive: true,
    name: 'Ana Torres',
    memberCode: null
  }));
  jest
    .spyOn(LeagueStandingModel, 'aggregate')
    .mockResolvedValue([{ userId: winnerId, points: 90, user: { name: 'Ana Torres' } }]);
  jest.spyOn(LeagueSeasonModel, 'findOne').mockImplementation(() => ({ lean: async () => stored }));
  const updateSeason = jest.spyOn(LeagueSeasonModel, 'findOneAndUpdate').mockImplementation((filter, update) => ({
    lean: async () => {
      if (filter.status === 'closed' && stored.status !== 'closed') return null;
      stored = { ...stored, ...update.$set };
      return stored;
    }
  }));

  const clientAuth = `Bearer ${JwtService.generateAccessToken({ id: userId, role: 'client' })}`;
  const adminAuth = `Bearer ${JwtService.generateAccessToken({ id: adminId, role: 'admin' })}`;
  const adminPath = `/league/admin/seasons/${season}`;
  await request(app).post(`${adminPath}/reopen`).set('Authorization', clientAuth).expect(403);
  const reopened = await request(app).post(`${adminPath}/reopen`).set('Authorization', adminAuth).expect(200);
  expect(reopened.body).toMatchObject({
    message: 'Liga reabierta',
    data: { status: 'open', winners: [], closedAt: null, reopenedBy: adminId, reopenedAt: expect.any(String) }
  });
  expect(updateSeason.mock.calls[0][0]).toEqual({ season, status: 'closed' });
  await request(app).post(`${adminPath}/reopen`).set('Authorization', adminAuth).expect(409);

  const closed = await request(app).post(`${adminPath}/close`).set('Authorization', adminAuth).send({}).expect(200);
  expect(closed.body.data).toMatchObject({
    status: 'closed',
    winners: [{ position: 1, userId: winnerId, displayName: 'Ana T.', memberCode: null, points: 90 }]
  });
  expect(updateSeason.mock.calls[2][0]).toEqual({ season, status: { $ne: 'closed' }, reopenedAt: stored.reopenedAt });
});
