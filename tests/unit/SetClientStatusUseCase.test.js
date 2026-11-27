import { jest } from '@jest/globals';
import { SetClientStatusUseCase } from '../../src/domains/auth/application/admin/SetClientStatusUseCase.js';
import { NotFoundError, ValidationError } from '../../src/shared/domain/DomainError.js';

describe('SetClientStatusUseCase', () => {
  const mockUserRepository = {
    findById: jest.fn(),
    setActive: jest.fn()
  };

  let useCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new SetClientStatusUseCase(mockUserRepository);
  });

  it('should throw NotFoundError if user does not exist', async () => {
    mockUserRepository.findById.mockResolvedValue(null);

    await expect(useCase.execute('unknown_id', { isActive: false })).rejects.toThrow(NotFoundError);
    expect(mockUserRepository.setActive).not.toHaveBeenCalled();
  });

  it('should throw ValidationError (400) if attempting to modify status of an admin', async () => {
    mockUserRepository.findById.mockResolvedValue({
      _id: 'admin_1',
      name: 'Admin Principal',
      role: 'admin',
      isActive: true
    });

    await expect(useCase.execute('admin_1', { isActive: false })).rejects.toThrow(ValidationError);
    await expect(useCase.execute('admin_1', { isActive: false })).rejects.toThrow(
      'No se puede modificar el estado de un administrador'
    );
    expect(mockUserRepository.setActive).not.toHaveBeenCalled();
  });

  it('should successfully update client status to inactive (blocked)', async () => {
    mockUserRepository.findById.mockResolvedValue({
      _id: 'client_1',
      name: 'Cliente Bloqueable',
      role: 'client',
      isActive: true
    });

    mockUserRepository.setActive.mockResolvedValue({
      _id: 'client_1',
      name: 'Cliente Bloqueable',
      role: 'client',
      isActive: false
    });

    const result = await useCase.execute('client_1', { isActive: false });

    expect(mockUserRepository.setActive).toHaveBeenCalledWith('client_1', false);
    expect(result).toEqual({
      _id: 'client_1',
      name: 'Cliente Bloqueable',
      isActive: false
    });
  });

  it('should successfully update client status to active (unblocked)', async () => {
    mockUserRepository.findById.mockResolvedValue({
      _id: 'client_1',
      name: 'Cliente Bloqueado',
      role: 'client',
      isActive: false
    });

    mockUserRepository.setActive.mockResolvedValue({
      _id: 'client_1',
      name: 'Cliente Bloqueado',
      role: 'client',
      isActive: true
    });

    const result = await useCase.execute('client_1', { isActive: true });

    expect(mockUserRepository.setActive).toHaveBeenCalledWith('client_1', true);
    expect(result).toEqual({
      _id: 'client_1',
      name: 'Cliente Bloqueado',
      isActive: true
    });
  });

  it('should invalidate/update cache through IUserStatusCache port if provided', async () => {
    const mockCache = {
      set: jest.fn(),
      invalidate: jest.fn()
    };
    const useCaseWithCache = new SetClientStatusUseCase(mockUserRepository, mockCache);

    mockUserRepository.findById.mockResolvedValue({
      _id: 'client_1',
      name: 'Cliente Activo',
      role: 'client',
      isActive: true
    });
    mockUserRepository.setActive.mockResolvedValue({
      _id: 'client_1',
      name: 'Cliente Activo',
      role: 'client',
      isActive: false
    });

    await useCaseWithCache.execute('client_1', { isActive: false });

    expect(mockCache.set).toHaveBeenCalledWith('client_1', false);
  });
});
