import { ForbiddenError } from '../../../shared/domain/DomainError.js';
import { RaffleNotFound } from '../domain/RaffleErrors.js';
import { computePhase } from '../domain/RaffleRules.js';

export class GetAdminRaffleUseCase {
  /**
   * @param {import('../domain/IRaffleRepository').IRaffleRepository} raffleRepository
   * @param {import('../domain/IRosterRepository').IRosterRepository} rosterRepository
   */
  constructor(raffleRepository, rosterRepository) {
    this.raffleRepository = raffleRepository;
    this.rosterRepository = rosterRepository;
  }

  async execute(id, user) {
    if (!user || user.role !== 'admin') {
      throw new ForbiddenError('Admin privileges required');
    }

    const raffle = await this.raffleRepository.findById(id);
    if (!raffle) {
      throw new RaffleNotFound();
    }

    const now = new Date();
    const isCompleted = raffle.status === 'completed';
    const participantCount = isCompleted
      ? (raffle.draw?.poolSnapshot || []).length
      : await this.rosterRepository.countActive();

    return {
      _id: raffle._id,
      month: raffle.month,
      status: raffle.status,
      isTest: raffle.isTest,
      raffleDate: raffle.raffleDate,
      prize: raffle.prize,
      winner: raffle.winner,
      winnerId: raffle.winnerId,
      draw: raffle.draw,
      poolSnapshot: isCompleted ? raffle.draw?.poolSnapshot || [] : [],
      cancelledAt: raffle.cancelledAt,
      cancelReason: raffle.cancelReason,
      createdAt: raffle.createdAt,
      phase: computePhase(raffle, now),
      participantCount
    };
  }
}
