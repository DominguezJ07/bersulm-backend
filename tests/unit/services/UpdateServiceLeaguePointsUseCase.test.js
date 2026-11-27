import { jest } from '@jest/globals';
import { UpdateServiceLeaguePointsUseCase } from '../../../src/domains/services/application/UpdateServiceLeaguePointsUseCase.js';
import { ValidationError } from '../../../src/shared/domain/DomainError.js';
import { ServiceNotFound } from '../../../src/domains/services/domain/ServiceErrors.js';

describe('UpdateServiceLeaguePointsUseCase', () => {
  let useCase;
  let mockServiceRepo;

  beforeEach(() => {
    mockServiceRepo = {
      updateLeaguePoints: jest.fn()
    };
    useCase = new UpdateServiceLeaguePointsUseCase(mockServiceRepo);
  });

  it('actualiza los puntos de Liga a 15 exitosamente', async () => {
    const fakeService = {
      id: '507f1f77bcf86cd799439011',
      name: 'Corte Clásico',
      price: 25000,
      leaguePoints: 15
    };
    mockServiceRepo.updateLeaguePoints.mockResolvedValue(fakeService);

    const result = await useCase.execute({
      serviceId: '507f1f77bcf86cd799439011',
      leaguePoints: 15
    });

    expect(mockServiceRepo.updateLeaguePoints).toHaveBeenCalledWith('507f1f77bcf86cd799439011', 15);
    expect(result).toEqual(fakeService);
    expect(result.leaguePoints).toBe(15);
  });

  it('permite poner los puntos en 0 (quitar puntos)', async () => {
    const fakeService = {
      id: '507f1f77bcf86cd799439011',
      name: 'Corte Clásico',
      price: 25000,
      leaguePoints: 0
    };
    mockServiceRepo.updateLeaguePoints.mockResolvedValue(fakeService);

    const result = await useCase.execute({
      serviceId: '507f1f77bcf86cd799439011',
      leaguePoints: 0
    });

    expect(mockServiceRepo.updateLeaguePoints).toHaveBeenCalledWith('507f1f77bcf86cd799439011', 0);
    expect(result.leaguePoints).toBe(0);
  });

  it('lanza ValidationError (400) si leaguePoints es negativo (-1)', async () => {
    await expect(useCase.execute({ serviceId: '507f1f77bcf86cd799439011', leaguePoints: -1 })).rejects.toThrow(
      ValidationError
    );
    expect(mockServiceRepo.updateLeaguePoints).not.toHaveBeenCalled();
  });

  it('lanza ValidationError (400) si leaguePoints supera 1000 (1001)', async () => {
    await expect(useCase.execute({ serviceId: '507f1f77bcf86cd799439011', leaguePoints: 1001 })).rejects.toThrow(
      ValidationError
    );
    expect(mockServiceRepo.updateLeaguePoints).not.toHaveBeenCalled();
  });

  it('lanza ValidationError (400) si leaguePoints es decimal (2.5)', async () => {
    await expect(useCase.execute({ serviceId: '507f1f77bcf86cd799439011', leaguePoints: 2.5 })).rejects.toThrow(
      ValidationError
    );
    expect(mockServiceRepo.updateLeaguePoints).not.toHaveBeenCalled();
  });

  it('lanza ValidationError (400) si leaguePoints no es numérico ("abc")', async () => {
    await expect(useCase.execute({ serviceId: '507f1f77bcf86cd799439011', leaguePoints: 'abc' })).rejects.toThrow(
      ValidationError
    );
    expect(mockServiceRepo.updateLeaguePoints).not.toHaveBeenCalled();
  });

  it('lanza ServiceNotFound (404) si el servicio no existe', async () => {
    mockServiceRepo.updateLeaguePoints.mockResolvedValue(null);

    await expect(useCase.execute({ serviceId: 'nonexistent-id', leaguePoints: 20 })).rejects.toThrow(ServiceNotFound);
  });
});
