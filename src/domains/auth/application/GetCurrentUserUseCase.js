export class GetCurrentUserUseCase {
  /**
   * @param {import('../domain/IUserRepository').IUserRepository} userRepository
   * @param {import('./EnsureMemberCodeUseCase').EnsureMemberCodeUseCase} [ensureMemberCodeUseCase]
   */
  constructor(userRepository, ensureMemberCodeUseCase = null) {
    this.userRepository = userRepository;
    this.ensureMemberCodeUseCase = ensureMemberCodeUseCase;
  }

  async execute(userId) {
    let user = await this.userRepository.findById(userId);
    if (!user) {
      throw new Error('Usuario no encontrado');
    }

    if (this.ensureMemberCodeUseCase) {
      user = await this.ensureMemberCodeUseCase.execute(user);
    }

    const { passwordHash, fcmTokens, ...userResponse } = user;
    return userResponse;
  }
}
