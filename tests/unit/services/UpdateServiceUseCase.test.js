import { jest } from '@jest/globals';
import { UpdateServiceUseCase } from '../../../src/domains/services/application/UpdateServiceUseCase.js';
import { ServiceNotFound } from '../../../src/domains/services/domain/ServiceErrors.js';

describe('UpdateServiceUseCase', () => {
  let useCase;
  let mockServiceRepo;

  beforeEach(() => {
    mockServiceRepo = {
      findById: jest.fn(),
      update: jest.fn()
    };
    useCase = new UpdateServiceUseCase(mockServiceRepo);
  });

  it('actualiza los campos permitidos e ignora campos no permitidos como _id y createdAt', async () => {
    const existingService = {
      _id: '507f1f77bcf86cd799439011',
      name: 'Corte Original',
      price: 20000,
      createdAt: new Date('2025-01-01')
    };
    mockServiceRepo.findById.mockResolvedValue(existingService);
    mockServiceRepo.update.mockImplementation((s) => Promise.resolve(s));

    const updated = await useCase.execute('507f1f77bcf86cd799439011', {
      name: 'Corte Actualizado',
      price: 25000,
      _id: 'malicious-hacked-id',
      createdAt: new Date('2099-01-01'),
      injectedField: 'hack'
    });

    expect(updated._id).toBe('507f1f77bcf86cd799439011');
    expect(updated.createdAt).toEqual(new Date('2025-01-01'));
    expect(updated.injectedField).toBeUndefined();
    expect(updated.name).toBe('Corte Actualizado');
    expect(updated.price).toBe(25000);
    expect(updated.updatedAt).toBeInstanceOf(Date);
  });

  it('lanza ServiceNotFound si el servicio no existe', async () => {
    mockServiceRepo.findById.mockResolvedValue(null);

    await expect(useCase.execute('nonexistent-id', { name: 'Otro' })).rejects.toThrow(ServiceNotFound);
  });
});
