import { jest } from '@jest/globals';
import bcrypt from 'bcryptjs';
import { LoginUseCase } from '../../src/domains/auth/application/LoginUseCase.js';
import { InvalidCredentials } from '../../src/domains/auth/domain/AuthErrors.js';

const mockUserRepository = {
  findByEmail: jest.fn()
};

const mockTokenService = {
  generateAccessToken: jest.fn(),
  generateRefreshToken: jest.fn()
};

const mockBcryptService = {
  compare: jest.fn(),
  hash: jest.fn()
};

const mockLoginAttemptRepository = {
  getStatus: jest.fn().mockResolvedValue(null),
  registerFailure: jest.fn(),
  reset: jest.fn()
};

describe('LoginUseCase', () => {
  let useCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new LoginUseCase(
      mockUserRepository,
      mockTokenService,
      mockBcryptService,
      null,
      mockLoginAttemptRepository
    );
  });

  it('should throw InvalidCredentials when user not found', async () => {
    mockUserRepository.findByEmail.mockResolvedValue(null);
    await expect(useCase.execute({ email: 'test@test.com', password: '123456' })).rejects.toThrow(InvalidCredentials);
  });

  it('should throw InvalidCredentials when password is wrong', async () => {
    const hash = await bcrypt.hash('correct_password', 4);
    mockUserRepository.findByEmail.mockResolvedValue({
      _id: '123',
      email: 'test@test.com',
      passwordHash: hash,
      role: 'client'
    });
    mockBcryptService.compare.mockResolvedValue(false);
    await expect(useCase.execute({ email: 'test@test.com', password: 'wrong_password' })).rejects.toThrow(
      InvalidCredentials
    );
    expect(mockBcryptService.compare).toHaveBeenCalledWith('wrong_password', hash);
  });

  it('should return user and token on successful login', async () => {
    const hash = await bcrypt.hash('correct_password', 4);
    const mockUser = {
      _id: '123',
      email: 'test@test.com',
      passwordHash: hash,
      role: 'client',
      toString: () => '123'
    };

    mockUserRepository.findByEmail.mockResolvedValue(mockUser);
    mockBcryptService.compare.mockResolvedValue(true);
    mockTokenService.generateAccessToken.mockReturnValue('access_token');
    mockTokenService.generateRefreshToken.mockReturnValue('refresh_token');

    const result = await useCase.execute({ email: 'test@test.com', password: 'correct_password' });

    expect(result.user).toBe(mockUser);
    expect(result.token).toBe('access_token');
    expect(result.refreshToken).toBe('refresh_token');
    expect(mockBcryptService.compare).toHaveBeenCalledWith('correct_password', hash);
  });

  it('should call ensureMemberCodeUseCase and return updated user with memberCode on login', async () => {
    const hash = await bcrypt.hash('correct_password', 4);
    const mockUser = {
      _id: '123',
      name: 'Cliente Prueba',
      email: 'cliente@test.com',
      passwordHash: hash,
      role: 'client',
      memberCode: null
    };

    const mockEnsureMemberCode = {
      execute: jest.fn().mockResolvedValue({
        ...mockUser,
        memberCode: 'BS099'
      })
    };

    const useCaseWithCode = new LoginUseCase(
      mockUserRepository,
      mockTokenService,
      mockBcryptService,
      mockEnsureMemberCode,
      mockLoginAttemptRepository
    );

    mockUserRepository.findByEmail.mockResolvedValue(mockUser);
    mockBcryptService.compare.mockResolvedValue(true);
    mockTokenService.generateAccessToken.mockReturnValue('access_token');
    mockTokenService.generateRefreshToken.mockReturnValue('refresh_token');

    const result = await useCaseWithCode.execute({ email: 'cliente@test.com', password: 'correct_password' });

    expect(mockEnsureMemberCode.execute).toHaveBeenCalledWith(mockUser);
    expect(result.user.memberCode).toBe('BS099');
  });

  it('should throw AccountBlockedError (403) when user account is inactive (blocked)', async () => {
    const hash = await bcrypt.hash('correct_password', 4);
    const mockBlockedUser = {
      _id: '123',
      name: 'Cliente Bloqueado',
      email: 'bloqueado@test.com',
      passwordHash: hash,
      role: 'client',
      isActive: false
    };

    mockUserRepository.findByEmail.mockResolvedValue(mockBlockedUser);
    mockBcryptService.compare.mockResolvedValue(true);

    await expect(useCase.execute({ email: 'bloqueado@test.com', password: 'correct_password' })).rejects.toMatchObject({
      statusCode: 403,
      code: 'ACCOUNT_BLOCKED',
      message: 'Tu cuenta está bloqueada. Contacta a la barbería.'
    });
  });
});
