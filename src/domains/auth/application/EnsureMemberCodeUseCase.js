export class EnsureMemberCodeUseCase {
  /**
   * @param {import('../domain/IUserRepository').IUserRepository} userRepository
   * @param {import('../domain/IMemberCodeGenerator').IMemberCodeGenerator} memberCodeGenerator
   */
  constructor(userRepository, memberCodeGenerator) {
    this.userRepository = userRepository;
    this.memberCodeGenerator = memberCodeGenerator;
  }

  /**
   * Assigns a memberCode to the user if they are a client and do not have one yet.
   * If the user already has a memberCode or has role 'admin', returns the user as is.
   *
   * @param {import('../domain/User.entity').User|object} user
   * @returns {Promise<import('../domain/User.entity').User|object>}
   */
  async execute(user) {
    if (!user) {
      return user;
    }

    if (user.role === 'client' && !user.memberCode) {
      const code = await this.memberCodeGenerator.next();
      const userId = user._id?.toString() || user.id?.toString() || user._id;
      const updated = await this.userRepository.assignMemberCodeIfMissing(userId, code);
      return updated || user;
    }

    return user;
  }
}
