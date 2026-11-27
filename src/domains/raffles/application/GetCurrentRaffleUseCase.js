import { RaffleNotFound } from '../domain/RaffleErrors.js';
import { computePhase } from '../domain/RaffleRules.js';

export class GetCurrentRaffleUseCase {
  constructor(raffleRepository) {
    this.raffleRepository = raffleRepository;
  }

  async execute() {
    const raffle = await this.raffleRepository.findCurrent();
    if (!raffle) {
      throw new RaffleNotFound();
    }

    const now = new Date();
    const countdown = Math.max(0, Math.floor((new Date(raffle.raffleDate).getTime() - now.getTime()) / 1000));

    return {
      raffle: {
        _id: raffle._id,
        status: raffle.status,
        raffleDate: raffle.raffleDate,
        prize: raffle.prize
      },
      countdown,
      phase: computePhase(raffle, now),
      prize: raffle.prize
    };
  }
}
