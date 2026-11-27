import { ForbiddenError } from '../../../shared/domain/DomainError.js';
import { RosterParticipantNotFound } from '../domain/RaffleErrors.js';

export class DeleteRosterParticipantUseCase {
  /**
   * @param {import('../domain/IRosterRepository').IRosterRepository} rosterRepository
   */
  constructor(rosterRepository) {
    this.rosterRepository = rosterRepository;
  }

  async execute(id, user) {
    if (!user || user.role !== 'admin') {
      throw new ForbiddenError('Admin privileges required');
    }

    const participant = await this.rosterRepository.findById(id);
    if (!participant) {
      throw new RosterParticipantNotFound();
    }

    await this.rosterRepository.deleteById(id);

    return { success: true, id };
  }
}
