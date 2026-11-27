import { ForbiddenError } from '../../../shared/domain/DomainError.js';
import { RaffleNotFound, RaffleNotActive } from '../domain/RaffleErrors.js';

export class CancelRaffleUseCase {
  /**
   * @param {import('../domain/IRaffleRepository').IRaffleRepository} raffleRepository
   */
  constructor(raffleRepository) {
    this.raffleRepository = raffleRepository;
  }

  async execute(id, { reason = '' } = {}, user) {
    if (!user || user.role !== 'admin') {
      throw new ForbiddenError('Admin privileges required');
    }

    const raffle = await this.raffleRepository.findById(id);
    if (!raffle) {
      throw new RaffleNotFound();
    }

    if (raffle.status !== 'active') {
      throw new RaffleNotActive('Solo se pueden cancelar sorteos activos');
    }

    return await this.raffleRepository.updateById(id, {
      status: 'cancelled',
      cancelledAt: new Date(),
      cancelReason: reason ? String(reason).trim() : ''
    });
  }
}
