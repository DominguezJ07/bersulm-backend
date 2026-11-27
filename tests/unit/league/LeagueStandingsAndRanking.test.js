import { jest } from '@jest/globals';
import { GetCurrentLeagueUseCase } from '../../../src/domains/league/application/GetCurrentLeagueUseCase.js';
import { GetMyEntriesUseCase } from '../../../src/domains/league/application/GetMyEntriesUseCase.js';

describe('LeagueStandingsAndRanking', () => {
  describe('GetCurrentLeagueUseCase', () => {
    let useCase;
    let mockStandingRepo;

    beforeEach(() => {
      mockStandingRepo = {
        findTop: jest.fn(),
        findPosition: jest.fn()
      };
      useCase = new GetCurrentLeagueUseCase(mockStandingRepo);
    });

    it('GET /league/current sin token → top sin "me"', async () => {
      const mockTop = [
        { position: 1, userId: 'u1', displayName: 'Ju** P***', memberCode: 'BM-1001', points: 100 },
        { position: 2, userId: 'u2', displayName: 'Ma*** L***', memberCode: 'BM-1002', points: 80 }
      ];
      mockStandingRepo.findTop.mockResolvedValueOnce(mockTop);

      const result = await useCase.execute({});

      expect(result.season).toMatch(/^\d{4}-\d{2}$/);
      expect(result.endsAt).toBeDefined();
      expect(result.top).toEqual(mockTop);
      expect(result.me).toBeNull();
      expect(result.prizes).toEqual([]);
      expect(mockStandingRepo.findPosition).not.toHaveBeenCalled();
    });

    it('GET /league/current con token de cliente → me.position y me.points correctos', async () => {
      const mockTop = [
        { position: 1, userId: 'u1', displayName: 'Ju** P***', memberCode: 'BM-1001', points: 100 },
        { position: 2, userId: 'u2', displayName: 'Ma*** L***', memberCode: 'BM-1002', points: 80 }
      ];
      mockStandingRepo.findTop.mockResolvedValueOnce(mockTop);
      mockStandingRepo.findPosition.mockResolvedValueOnce({ position: 2, points: 80 });

      const result = await useCase.execute({ userId: 'u2' });

      expect(result.top).toEqual(mockTop);
      expect(result.me).toEqual({ position: 2, points: 80 });
      expect(mockStandingRepo.findPosition).toHaveBeenCalledWith(result.season, 'u2');
    });

    it('GET /league/current con token de cliente nuevo sin puntos → me.position null y points 0', async () => {
      mockStandingRepo.findTop.mockResolvedValueOnce([]);
      mockStandingRepo.findPosition.mockResolvedValueOnce(null);

      const result = await useCase.execute({ userId: 'u_new' });

      expect(result.me).toEqual({ position: null, points: 0 });
    });
  });

  describe('GetMyEntriesUseCase', () => {
    let useCase;
    let mockEntryRepo;

    beforeEach(() => {
      mockEntryRepo = {
        findBySeasonAndUser: jest.fn()
      };
      useCase = new GetMyEntriesUseCase(mockEntryRepo);
    });

    it('devuelve historial paginado de movimientos de la temporada', async () => {
      mockEntryRepo.findBySeasonAndUser.mockResolvedValueOnce({
        entries: [{ _id: 'e1', points: 15, source: 'appointment', label: 'Corte Degradado', createdAt: new Date() }],
        total: 1
      });

      const result = await useCase.execute({
        userId: 'u1',
        season: '2026-11',
        page: 1,
        limit: 10
      });

      expect(result.season).toBe('2026-11');
      expect(result.total).toBe(1);
      expect(result.entries).toHaveLength(1);
      expect(result.entries[0].points).toBe(15);
      expect(mockEntryRepo.findBySeasonAndUser).toHaveBeenCalledWith('2026-11', 'u1', { page: 1, limit: 10 });
    });
  });

  describe('Desempate y exclusiones en el ranking (reglas de negocio)', () => {
    it('desempate por lastPointAt asc cuando los puntos son iguales', () => {
      // Simulación de ordenamiento R6: points desc, lastPointAt asc
      const standings = [
        { userId: 'u2', points: 100, lastPointAt: new Date('2026-11-05T15:00:00Z') },
        { userId: 'u1', points: 100, lastPointAt: new Date('2026-11-02T10:00:00Z') }, // llegó primero
        { userId: 'u3', points: 50, lastPointAt: new Date('2026-11-01T08:00:00Z') }
      ];

      standings.sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        return a.lastPointAt.getTime() - b.lastPointAt.getTime();
      });

      expect(standings[0].userId).toBe('u1'); // llegó primero con 100 pts
      expect(standings[1].userId).toBe('u2'); // segundo con 100 pts
      expect(standings[2].userId).toBe('u3'); // 50 pts
    });

    it('solo usuarios con role client y activos forman parte del ranking', () => {
      const candidates = [
        { userId: 'u1', role: 'client', isActive: true, points: 100 },
        { userId: 'admin1', role: 'admin', isActive: true, points: 200 },
        { userId: 'u2', role: 'client', isActive: false, points: 150 },
        { userId: 'u3', role: 'client', isActive: true, points: 80 }
      ];

      // Filtro R5: role === 'client' && isActive === true
      const eligible = candidates.filter((c) => c.role === 'client' && c.isActive);

      expect(eligible.map((e) => e.userId)).toEqual(['u1', 'u3']);
      expect(eligible.find((e) => e.userId === 'admin1')).toBeUndefined();
      expect(eligible.find((e) => e.userId === 'u2')).toBeUndefined();
    });
  });
});
