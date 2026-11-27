import { ForbiddenError } from '../../../shared/domain/DomainError.js';

export class ListRosterUseCase {
  /**
   * @param {import('../domain/IRosterRepository').IRosterRepository} rosterRepository
   */
  constructor(rosterRepository) {
    this.rosterRepository = rosterRepository;
  }

  async execute(user) {
    if (!user || user.role !== 'admin') {
      throw new ForbiddenError('Admin privileges required');
    }

    const participants = await this.rosterRepository.findAll({ includeInactive: true });

    return {
      participants,
      total: participants.length,
      activeCount: participants.filter((p) => p.isActive).length
    };
  }
}
