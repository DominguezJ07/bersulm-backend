import { jest } from '@jest/globals';
import { AddManualPointsUseCase } from '../../../src/domains/league/application/AddManualPointsUseCase.js';
import { LeagueValidationError } from '../../../src/domains/league/domain/LeagueErrors.js';
import { NotFoundError, ConflictError } from '../../../src/shared/domain/DomainError.js';

describe('AddManualPointsUseCase - source: product y control de temporada', () => {
  let useCase;
  let mockEntryRepo;
  let mockStandingRepo;
  let mockUserRepo;
  let mockProductRepo;
  let mockSeasonRepo;
  let mockSocketNotifier;

  beforeEach(() => {
    mockEntryRepo = {
      create: jest.fn((entry) => Promise.resolve({ _id: 'entry_p1', ...entry }))
    };
    mockStandingRepo = {
      getPoints: jest.fn().mockResolvedValue(50),
      increment: jest.fn().mockResolvedValue({ points: 90 })
    };
    mockUserRepo = {
      findById: jest.fn().mockResolvedValue({ _id: 'user_client', role: 'client', isActive: true })
    };
    mockProductRepo = {
      findById: jest.fn()
    };
    mockSeasonRepo = {
      findBySeason: jest.fn().mockResolvedValue({ status: 'open' })
    };
    mockSocketNotifier = jest.fn();

    useCase = new AddManualPointsUseCase(
      mockEntryRepo,
      mockStandingRepo,
      mockUserRepo,
      mockSocketNotifier,
      mockProductRepo,
      mockSeasonRepo
    );
  });

  it('puntos por producto: toma los puntos y label del producto, ignorando los del body', async () => {
    mockProductRepo.findById.mockResolvedValueOnce({
      _id: 'prod_99',
      name: 'Pomada Premium',
      points: 40,
      isActive: true
    });

    const result = await useCase.execute({
      userId: 'user_client',
      points: 999, // Debe ser ignorado
      source: 'product',
      productId: 'prod_99',
      adminId: 'admin_1'
    });

    expect(mockProductRepo.findById).toHaveBeenCalledWith('prod_99');
    expect(mockEntryRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user_client',
        points: 40, // Tomado del producto
        source: 'product',
        productId: 'prod_99',
        label: 'Compra: Pomada Premium'
      })
    );
    expect(mockStandingRepo.increment).toHaveBeenCalledWith(expect.any(String), 'user_client', 40, expect.any(Date));
    expect(result.currentPoints).toBe(90);
  });

  it('falla con 400 si el producto está inactivo', async () => {
    mockProductRepo.findById.mockResolvedValueOnce({
      _id: 'prod_inactive',
      name: 'Cera Vieja',
      points: 30,
      isActive: false
    });

    await expect(
      useCase.execute({
        userId: 'user_client',
        source: 'product',
        productId: 'prod_inactive'
      })
    ).rejects.toThrow(LeagueValidationError);
  });

  it('falla con 404 si el producto no existe', async () => {
    mockProductRepo.findById.mockResolvedValueOnce(null);

    await expect(
      useCase.execute({
        userId: 'user_client',
        source: 'product',
        productId: 'prod_nonexistent'
      })
    ).rejects.toThrow(NotFoundError);
  });

  it('falla con 409 si la temporada actual está cerrada', async () => {
    mockSeasonRepo.findBySeason.mockResolvedValueOnce({
      season: '2026-11',
      status: 'closed'
    });

    await expect(
      useCase.execute({
        userId: 'user_client',
        points: 20,
        source: 'manual',
        reason: 'Excelente cliente'
      })
    ).rejects.toThrow(ConflictError);
  });
});
