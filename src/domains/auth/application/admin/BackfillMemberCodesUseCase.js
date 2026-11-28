export class BackfillMemberCodesUseCase {
  /**
   * @param {import('../../domain/IUserRepository').IUserRepository} userRepository
   * @param {import('../../domain/IMemberCodeGenerator').IMemberCodeGenerator} memberCodeGenerator
   */
  constructor(userRepository, memberCodeGenerator) {
    this.userRepository = userRepository;
    this.memberCodeGenerator = memberCodeGenerator;
  }

  async execute() {
    const clientsWithoutCode = await this.userRepository.findClientsWithoutCode();

    let from = null;
    let to = null;
    let assigned = 0;
    let failed = 0;

    for (const client of clientsWithoutCode ?? []) {
      const code = await this.memberCodeGenerator.next();
      const updated = await this.userRepository.assignMemberCodeIfMissing(client._id, code);
      if (updated?.memberCode !== code) {
        failed++;
        continue;
      }
      if (!from) {
        from = code;
      }
      to = code;
      assigned++;
    }

    return {
      assigned,
      from,
      to,
      failed
    };
  }
}
