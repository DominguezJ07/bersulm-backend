import { maskWinnerName } from '../domain/RaffleRules.js';

export class GetRaffleHistoryUseCase {
  /**
   * @param {import('../domain/IRaffleRepository').IRaffleRepository} raffleRepository
   */
  constructor(raffleRepository) {
    this.raffleRepository = raffleRepository;
  }

  async execute({ page = 1, limit = 10 } = {}) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(20, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const { raffles, total } = await this.raffleRepository.findCompletedPublic({ skip, limit: limitNum });

    const items = raffles.map((raffle) => ({
      raffleId: raffle._id,
      prizeName: raffle.prize?.name || '',
      prizeImage: raffle.prize?.images?.[0] || null,
      raffleDate: raffle.raffleDate,
      spunAt: raffle.draw?.spunAt || raffle.raffleDate,
      winnerDisplayName:
        maskWinnerName(raffle.winner?.name) + (raffle.winner?.memberCode ? ` · ${raffle.winner.memberCode}` : ''),
      participantCount: raffle.draw?.poolSnapshot?.length || raffle.manualParticipants?.length || 0
    }));

    return {
      raffles: items,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum)
    };
  }
}
