import { computeDefaultRaffleDate } from '../domain/RaffleSchedule.js';
import { computePhase, mapPublicRaffleWinner } from '../domain/RaffleRules.js';

export class GetNextRaffleUseCase {
  constructor(raffleRepository, { offset = '-05:00', hour = 19 } = {}) {
    this.raffleRepository = raffleRepository;
    this.offset = offset;
    this.hour = hour;
  }

  async execute(now = new Date()) {
    const nowDate = now instanceof Date ? now : new Date(now);
    const [current, lastCompleted] = await Promise.all([
      this.raffleRepository.findNextPublic(),
      this.raffleRepository.findLastCompletedPublic()
    ]);
    const latestWinner = lastCompleted
      ? { raffleId: lastCompleted.raffleId, ...mapPublicRaffleWinner(lastCompleted.winner) }
      : null;

    let raffleDate;
    let source;
    let prizeName;
    let prizeDescription;
    let prizeImage;
    let raffleId;
    let status;

    if (current) {
      raffleDate = current.raffleDate;
      source = 'raffle';
      status = computePhase(current, nowDate);
      prizeName = current.prize?.name ?? null;
      prizeDescription = current.prize?.description ?? null;
      prizeImage = current.prize?.images?.[0] ?? null;
      raffleId = current._id;
    } else {
      raffleDate = computeDefaultRaffleDate(nowDate, { offset: this.offset, hour: this.hour });
      source = 'default';
      status = 'scheduled';
      prizeName = null;
      prizeDescription = null;
      prizeImage = null;
      raffleId = null;
    }

    const countdown = Math.max(0, Math.floor((new Date(raffleDate).getTime() - nowDate.getTime()) / 1000));

    return {
      raffleId,
      source,
      status,
      raffleDate: new Date(raffleDate).toISOString(),
      countdown,
      prizeName,
      prizeDescription,
      prizeImage,
      latestWinner
    };
  }
}
