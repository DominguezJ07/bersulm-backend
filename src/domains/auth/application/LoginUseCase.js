import { createHash } from 'node:crypto';
import { InvalidCredentials, AccountBlockedError, TooManyLoginAttempts } from '../domain/AuthErrors.js';

// Aplica el mismo costo de bcrypt cuando el correo no está registrado.
const DUMMY_PASSWORD_HASH = '$2b$12$6FBrDi28UvlFlNUMp14C3eUwHAA3drwIqfawg0i9/V7rS.g6qOokS';

export class LoginUseCase {
  /**
   * @param {import('../domain/IUserRepository.js').IUserRepository} userRepository
   * @param {import('../../../shared/infrastructure/jwt/JwtService.js').JwtService} tokenService
   * @param {import('../../../shared/infrastructure/bcrypt/BcryptService.js').BcryptService} bcryptService
   * @param {import('./EnsureMemberCodeUseCase.js').EnsureMemberCodeUseCase|null} ensureMemberCodeUseCase
   * @param {import('../domain/ILoginAttemptRepository.js').ILoginAttemptRepository} loginAttemptRepository
   */
  constructor(userRepository, tokenService, bcryptService, ensureMemberCodeUseCase, loginAttemptRepository) {
    this.userRepository = userRepository;
    this.tokenService = tokenService;
    this.bcryptService = bcryptService;
    this.ensureMemberCodeUseCase = ensureMemberCodeUseCase;
    this.loginAttemptRepository = loginAttemptRepository;
  }

  async execute({ email, password }) {
    const normalizedEmail = email.toLowerCase().trim();
    const key = createHash('sha256').update(normalizedEmail).digest('hex');
    const status = await this.loginAttemptRepository.getStatus(key);
    const remainingMs = status?.lockedUntil ? status.lockedUntil.getTime() - Date.now() : 0;
    if (remainingMs > 0) {
      throw new TooManyLoginAttempts(Math.ceil(remainingMs / 60_000));
    }

    const user = await this.userRepository.findByEmail(normalizedEmail);
    const isPasswordValid = await this.bcryptService.compare(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
    if (!user || !isPasswordValid) {
      await this.loginAttemptRepository.registerFailure(key);
      throw new InvalidCredentials();
    }

    if (user.isActive === false) {
      throw new AccountBlockedError();
    }

    let authenticatedUser = user;
    if (this.ensureMemberCodeUseCase) {
      authenticatedUser = await this.ensureMemberCodeUseCase.execute(user);
    }

    const token = this.tokenService.generateAccessToken({
      id: authenticatedUser._id.toString(),
      email: authenticatedUser.email,
      role: authenticatedUser.role,
      name: authenticatedUser.name
    });

    const refreshToken = this.tokenService.generateRefreshToken({
      id: authenticatedUser._id.toString(),
      email: authenticatedUser.email,
      role: authenticatedUser.role,
      name: authenticatedUser.name
    });

    await this.loginAttemptRepository.reset(key);
    return { user: authenticatedUser, token, refreshToken };
  }
}
