import { InvalidCredentials, AccountBlockedError } from '../domain/AuthErrors.js';

export class LoginUseCase {
  constructor(userRepository, tokenService, bcryptService, ensureMemberCodeUseCase = null) {
    this.userRepository = userRepository;
    this.tokenService = tokenService;
    this.bcryptService = bcryptService;
    this.ensureMemberCodeUseCase = ensureMemberCodeUseCase;
  }

  async execute({ email, password }) {
    const normalizedEmail = email.toLowerCase().trim();

    const user = await this.userRepository.findByEmail(normalizedEmail);
    if (!user) {
      throw new InvalidCredentials();
    }

    const isPasswordValid = await this.bcryptService.compare(password, user.passwordHash);
    if (!isPasswordValid) {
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

    return { user: authenticatedUser, token, refreshToken };
  }
}
