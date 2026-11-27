import { jest } from '@jest/globals';
import { GetCurrentUserUseCase } from '../../src/domains/auth/application/GetCurrentUserUseCase.js';

describe('GetCurrentUserUseCase', () => {
  const mockUserRepository = {
    findById: jest.fn()
  };

  const mockEnsureMemberCode = {
    execute: jest.fn()
  };

  let useCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new GetCurrentUserUseCase(mockUserRepository, mockEnsureMemberCode);
  });

  it('should throw error when user is not found', async () => {
    mockUserRepository.findById.mockResolvedValue(null);
    await expect(useCase.execute('unknown_id')).rejects.toThrow('Usuario no encontrado');
  });

  it('should return userResponse excluding passwordHash and fcmTokens, with memberCode ensured', async () => {
    const rawUser = {
      _id: 'user_1',
      name: 'Cliente Juan',
      email: 'juan@test.com',
      phone: '123456789',
      role: 'client',
      memberCode: null,
      avatar: null,
      birthday: null,
      passwordHash: 'secret_hash',
      fcmTokens: ['token_1'],
      createdAt: new Date('2026-01-01')
    };

    const userWithCode = {
      ...rawUser,
      memberCode: 'BS010'
    };

    mockUserRepository.findById.mockResolvedValue(rawUser);
    mockEnsureMemberCode.execute.mockResolvedValue(userWithCode);

    const result = await useCase.execute('user_1');

    expect(mockUserRepository.findById).toHaveBeenCalledWith('user_1');
    expect(mockEnsureMemberCode.execute).toHaveBeenCalledWith(rawUser);
    expect(result.memberCode).toBe('BS010');
    expect(result.passwordHash).toBeUndefined();
    expect(result.fcmTokens).toBeUndefined();
    expect(result._id).toBe('user_1');
    expect(result.name).toBe('Cliente Juan');
  });
});
