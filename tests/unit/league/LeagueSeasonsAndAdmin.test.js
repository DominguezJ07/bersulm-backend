import { jest } from '@jest/globals';
import { CloseSeasonUseCase } from '../../../src/domains/league/application/CloseSeasonUseCase.js';
import { RevertEntryUseCase } from '../../../src/domains/league/application/RevertEntryUseCase.js';
import { RecalculateStandingsUseCase } from '../../../src/domains/league/application/RecalculateStandingsUseCase.js';
import { GetLastClosedSeasonUseCase } from '../../../src/domains/league/application/GetLastClosedSeasonUseCase.js';
import { GetCurrentLeagueUseCase } from '../../../src/domains/league/application/GetCurrentLeagueUseCase.js';
import { currentSeason } from '../../../src/domains/league/domain/LeagueRules.js';
import { LeagueValidationError } from '../../../src/domains/league/domain/LeagueErrors.js';
import { ConflictError, NotFoundError } from '../../../src/shared/domain/DomainError.js';

describe('League Seasons & Admin Use Cases', () => {
  describe('CloseSeasonUseCase', () => {
    let mockSeasonRepo;
    let mockStandingRepo;
    let mockUserRepo;
    let useCase;

    beforeEach(() => {
      mockSeasonRepo = {
        findOrCreate: jest.fn(),
        closeSeason: jest.fn((season, data) => Promise.resolve({ season, status: 'closed', ...data }))
      };
      mockStandingRepo = {
        findTop: jest.fn().mockResolvedValue([
          { position: 1, userId: 'u1', displayName: 'Ju** P***', memberCode: 'BM-1001', points: 150 },
          { position: 2, userId: 'u2', displayName: 'Ma*** L***', memberCode: 'BM-1002', points: 120 },
          { position: 3, userId: 'u3', displayName: 'Ca**** G***', memberCode: 'BM-1003', points: 90 }
        ])
      };
      mockUserRepo = {
        findById: jest.fn((id) => Promise.resolve({ _id: id, name: `Nombre ${id}`, memberCode: `BM-${id}` }))
      };

      useCase = new CloseSeasonUseCase(mockSeasonRepo, mockStandingRepo, mockUserRepo);
    });

    it('cerrar mes actual sin force → 400', async () => {
      const current = currentSeason();
      await expect(
        useCase.execute({
          season: current,
          force: false,
          adminId: 'admin_1'
        })
      ).rejects.toThrow(LeagueValidationError);
    });

    it('cerrar mes actual con force: true → congela top 3 en winners y cierra temporada', async () => {
      const current = currentSeason();
      mockSeasonRepo.findOrCreate.mockResolvedValueOnce({
        season: current,
        status: 'open'
      });

      const result = await useCase.execute({
        season: current,
        force: true,
        adminId: 'admin_1'
      });

      expect(mockStandingRepo.findTop).toHaveBeenCalledWith(current, 3);
      expect(result.status).toBe('closed');
      expect(result.winners).toHaveLength(3);
      expect(result.winners[0]).toEqual({
        position: 1,
        userId: 'u1',
        displayName: 'Nombre U.',
        memberCode: 'BM-1001',
        points: 150
      });
      expect(mockSeasonRepo.closeSeason).toHaveBeenCalledWith(
        current,
        expect.objectContaining({ winners: expect.arrayContaining([expect.objectContaining({ name: 'Nombre u1' })]) })
      );
    });

    it('cerrar dos veces → 409', async () => {
      const current = currentSeason();
      mockSeasonRepo.findOrCreate.mockResolvedValueOnce({
        season: current,
        status: 'closed'
      });

      await expect(
        useCase.execute({
          season: current,
          force: true,
          adminId: 'admin_1'
        })
      ).rejects.toThrow(ConflictError);
    });
  });

  describe('RevertEntryUseCase', () => {
    let mockEntryRepo;
    let mockStandingRepo;
    let mockSocketNotifier;
    let useCase;

    beforeEach(() => {
      mockEntryRepo = {
        findById: jest.fn(),
        create: jest.fn((data) => Promise.resolve({ _id: 'revert_entry_id', ...data })),
        markReverted: jest.fn().mockResolvedValue(true)
      };
      mockStandingRepo = {
        increment: jest.fn().mockResolvedValue({ points: 25 })
      };
      mockSocketNotifier = jest.fn();

      useCase = new RevertEntryUseCase(mockEntryRepo, mockStandingRepo, mockSocketNotifier);
    });

    it('revertir movimiento crea movimiento compensatorio (-points) y actualiza standings', async () => {
      mockEntryRepo.findById.mockResolvedValueOnce({
        _id: 'orig_1',
        userId: 'u1',
        season: '2026-11',
        points: 50,
        source: 'manual',
        label: 'Bono',
        revertedBy: null
      });

      const result = await useCase.execute({ entryId: 'orig_1', adminId: 'admin_1' });

      expect(mockEntryRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'u1',
          season: '2026-11',
          points: -50,
          source: 'manual',
          label: 'Reversión de Bono'
        })
      );
      expect(mockEntryRepo.markReverted).toHaveBeenCalledWith('orig_1', 'revert_entry_id');
      expect(mockStandingRepo.increment).toHaveBeenCalledWith('2026-11', 'u1', -50, expect.any(Date));
      expect(result.currentPoints).toBe(25);
    });

    it('revertir dos veces → 409', async () => {
      mockEntryRepo.findById.mockResolvedValueOnce({
        _id: 'orig_1',
        revertedBy: 'already_reverted_id'
      });

      await expect(useCase.execute({ entryId: 'orig_1', adminId: 'admin_1' })).rejects.toThrow(ConflictError);
    });

    it('falla con 404 si el movimiento no existe', async () => {
      mockEntryRepo.findById.mockResolvedValueOnce(null);

      await expect(useCase.execute({ entryId: 'nonexistent', adminId: 'admin_1' })).rejects.toThrow(NotFoundError);
    });
  });

  describe('RecalculateStandingsUseCase', () => {
    it('recálculo reproduce los totales a partir de league_entries', async () => {
      const mockEntryRepo = {
        sumBySeason: jest.fn().mockResolvedValueOnce([
          { userId: 'u1', totalPoints: 100, lastPointAt: new Date('2026-11-01T10:00:00Z') },
          { userId: 'u2', totalPoints: 75, lastPointAt: new Date('2026-11-02T12:00:00Z') }
        ])
      };
      const mockStandingRepo = {
        replaceSeasonStandings: jest.fn().mockResolvedValueOnce(2)
      };

      const useCase = new RecalculateStandingsUseCase(mockEntryRepo, mockStandingRepo);
      const result = await useCase.execute({ season: '2026-11' });

      expect(mockEntryRepo.sumBySeason).toHaveBeenCalledWith('2026-11');
      expect(mockStandingRepo.replaceSeasonStandings).toHaveBeenCalledWith(
        '2026-11',
        expect.arrayContaining([
          expect.objectContaining({ userId: 'u1', totalPoints: 100 }),
          expect.objectContaining({ userId: 'u2', totalPoints: 75 })
        ])
      );
      expect(result.recalculatedUsers).toBe(2);
    });
  });

  describe('GetLastClosedSeasonUseCase', () => {
    it('GET /league/seasons/last devuelve ganadores enmascarados', async () => {
      const mockSeasonRepo = {
        findLastClosed: jest.fn().mockResolvedValueOnce({
          season: '2026-10',
          status: 'closed',
          closedAt: new Date('2026-10-31T23:59:59Z'),
          prizes: [{ position: 1, title: 'Corte Gratis', description: 'Por 1 mes' }],
          winners: [{ position: 1, userId: 'u1', name: 'Carlos Gomez', memberCode: 'BM-2001', points: 200 }]
        })
      };

      const useCase = new GetLastClosedSeasonUseCase(mockSeasonRepo);
      const result = await useCase.execute();

      expect(result.season).toBe('2026-10');
      expect(result.status).toBe('closed');
      expect(result.prizes).toHaveLength(1);
      expect(result.winners[0].displayName).toBe('Carlos G.');
      expect(result.winners[0].memberCode).toBe('BM-2001');
      expect(result.winners[0].points).toBe(200);
      expect(result.winners[0].name).toBeUndefined(); // No expone nombre completo
    });
  });

  describe('GetCurrentLeagueUseCase con prizes y status', () => {
    it('GET /league/current devuelve prizes y status de la temporada', async () => {
      const mockStandingRepo = {
        findTop: jest.fn().mockResolvedValueOnce([]),
        findPosition: jest.fn().mockResolvedValueOnce(null)
      };
      const mockSeasonRepo = {
        findOrCreate: jest.fn().mockResolvedValueOnce({
          season: '2026-11',
          status: 'open',
          prizes: [{ position: 1, title: 'Bono $50.000', description: 'En servicios' }]
        })
      };

      const useCase = new GetCurrentLeagueUseCase(mockStandingRepo, mockSeasonRepo);
      const result = await useCase.execute({});

      expect(result.status).toBe('open');
      expect(result.prizes).toHaveLength(1);
      expect(result.prizes[0].title).toBe('Bono $50.000');
    });
  });
});
