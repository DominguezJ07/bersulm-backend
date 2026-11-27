import { ForbiddenError } from '../../../shared/domain/DomainError.js';
import { computePhase } from '../domain/RaffleRules.js';

export class GetAdminRafflesUseCase {
  /**
   * @param {import('../domain/IRaffleRepository').IRaffleRepository} raffleRepository
   * @param {import('../domain/IRosterRepository').IRosterRepository} rosterRepository
   */
  constructor(raffleRepository, rosterRepository) {
    this.raffleRepository = raffleRepository;
    this.rosterRepository = rosterRepository;
  }

  async execute({ status, isTest, page = 1, limit = 20 } = {}, user) {
    if (!user || user.role !== 'admin') {
      throw new ForbiddenError('Admin privileges required');
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 20);
    const skip = (pageNum - 1) * limitNum;

    const [{ raffles, total }, activeRosterCount] = await Promise.all([
      this.raffleRepository.findAdmin({
        status,
        isTest,
        skip,
        limit: limitNum
      }),
      this.rosterRepository.countActive()
    ]);

    const now = new Date();
    const enriched = raffles.map((raffle) => {
      const isCompleted = raffle.status === 'completed';
      const participantCount = isCompleted ? (raffle.draw?.poolSnapshot || []).length : activeRosterCount;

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
        cancelledAt: raffle.cancelledAt,
        cancelReason: raffle.cancelReason,
        createdAt: raffle.createdAt,
        phase: computePhase(raffle, now),
        participantCount
      };
    });

    return {
      raffles: enriched,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum)
    };
  }
}
