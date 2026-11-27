import { ValidationError, ForbiddenError } from '../../../shared/domain/DomainError.js';
import { RaffleNotFound, RaffleNotActive } from '../domain/RaffleErrors.js';

export class ExtendRaffleUseCase {
  /**
   * @param {import('../domain/IRaffleRepository').IRaffleRepository} raffleRepository
   */
  constructor(raffleRepository) {
    this.raffleRepository = raffleRepository;
  }

  async execute(id, { minutes } = {}, user) {
    if (!user || user.role !== 'admin') {
      throw new ForbiddenError('Admin privileges required');
    }

    const mins = Number(minutes);
    if (!Number.isFinite(mins) || mins < 1 || mins > 43200) {
      throw new ValidationError('minutes debe ser entre 1 y 43200');
    }

    const raffle = await this.raffleRepository.findById(id);
    if (!raffle) {
      throw new RaffleNotFound();
    }

    if (raffle.status !== 'active') {
      throw new RaffleNotActive('Solo se pueden extender sorteos activos');
    }

    const currentBase = Math.max(new Date(raffle.raffleDate).getTime(), Date.now());
    const newDate = new Date(currentBase + mins * 60 * 1000);

    return await this.raffleRepository.updateById(id, { raffleDate: newDate });
  }
}
