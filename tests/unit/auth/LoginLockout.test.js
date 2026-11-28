import { createHash } from 'node:crypto';
import { jest } from '@jest/globals';
import { LoginUseCase } from '../../../src/domains/auth/application/LoginUseCase.js';
import { InvalidCredentials } from '../../../src/domains/auth/domain/AuthErrors.js';

const email = 'cliente@example.com';
const key = createHash('sha256').update(email).digest('hex');
const user = { _id: 'client_1', email, passwordHash: 'hash', role: 'client' };
const correctPassword = 'contraseña correcta';
const wrongPassword = 'contraseña incorrecta';

describe('Bloqueo de inicio de sesión por correo', () => {
  let now;
  let userRepository;
  let loginAttemptRepository;
  let loginUseCase;

  beforeEach(() => {
    now = new Date('2026-11-27T15:00:00Z').getTime();
    jest.spyOn(Date, 'now').mockImplementation(() => now);

    const attempts = new Map();
    loginAttemptRepository = {
      getStatus: jest.fn(async (key) => attempts.get(key) ?? null),
      registerFailure: jest.fn(async (key) => {
        const count = (attempts.get(key)?.count ?? 0) + 1;
        attempts.set(key, { count, lockedUntil: count === 5 ? new Date(now + 15 * 60_000) : null });
      }),
      reset: jest.fn(async (key) => attempts.delete(key))
    };
    userRepository = { findByEmail: jest.fn().mockResolvedValue(user) };
    const tokenService = {
      generateAccessToken: jest.fn().mockReturnValue('access_token'),
      generateRefreshToken: jest.fn().mockReturnValue('refresh_token')
    };
    const bcryptService = {
      compare: jest.fn(async (password, hash) => password === correctPassword && hash === user.passwordHash)
    };
    loginUseCase = new LoginUseCase(userRepository, tokenService, bcryptService, null, loginAttemptRepository);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('bloquea el sexto intento incluso con la clave correcta y permite entrar tras 15 minutos', async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
      await expect(loginUseCase.execute({ email, password: wrongPassword })).rejects.toThrow(InvalidCredentials);
    }

    await expect(
      loginUseCase.execute({ email: '  CLIENTE@EXAMPLE.COM ', password: correctPassword })
    ).rejects.toMatchObject({
      statusCode: 429,
      code: 'TOO_MANY_ATTEMPTS',
      message: 'Demasiados intentos. Intenta de nuevo en 15 minutos.'
    });
    expect(userRepository.findByEmail).toHaveBeenCalledTimes(5);
    expect(loginAttemptRepository.registerFailure).toHaveBeenCalledWith(key);

    now += 14 * 60_000 + 1_000;
    await expect(loginUseCase.execute({ email, password: correctPassword })).rejects.toMatchObject({
      message: 'Demasiados intentos. Intenta de nuevo en 1 minutos.'
    });

    now += 59_000;
    await expect(loginUseCase.execute({ email, password: correctPassword })).resolves.toEqual({
      user,
      token: 'access_token',
      refreshToken: 'refresh_token'
    });
  });

  it('reinicia el contador después de un inicio de sesión exitoso', async () => {
    for (let attempt = 0; attempt < 4; attempt++) {
      await expect(loginUseCase.execute({ email, password: wrongPassword })).rejects.toThrow(InvalidCredentials);
    }
    await loginUseCase.execute({ email, password: correctPassword });

    expect(loginAttemptRepository.reset).toHaveBeenCalledWith(key);
    await expect(loginUseCase.execute({ email, password: wrongPassword })).rejects.toThrow(InvalidCredentials);
    await expect(loginUseCase.execute({ email, password: correctPassword })).resolves.toMatchObject({ user });
  });

  it('cuenta y bloquea los intentos con un correo inexistente con las mismas respuestas', async () => {
    userRepository.findByEmail.mockResolvedValue(null);

    for (let attempt = 0; attempt < 5; attempt++) {
      await expect(loginUseCase.execute({ email, password: wrongPassword })).rejects.toThrow(InvalidCredentials);
    }

    expect(loginAttemptRepository.registerFailure).toHaveBeenCalledTimes(5);
    expect(loginAttemptRepository.registerFailure).toHaveBeenCalledWith(key);
    await expect(loginUseCase.execute({ email, password: correctPassword })).rejects.toMatchObject({
      statusCode: 429,
      code: 'TOO_MANY_ATTEMPTS',
      message: 'Demasiados intentos. Intenta de nuevo en 15 minutos.'
    });
  });
});
