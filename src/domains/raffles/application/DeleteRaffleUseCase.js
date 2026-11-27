import { ForbiddenError } from '../../../shared/domain/DomainError.js';
import { RaffleNotFound, RaffleCannotBeDeleted } from '../domain/RaffleErrors.js';

export class DeleteRaffleUseCase {
  /**
   * @param {import('../domain/IRaffleRepository').IRaffleRepository} raffleRepository
   */
  constructor(raffleRepository) {
    this.raffleRepository = raffleRepository;
  }

  async execute(id, user) {
    if (!user || user.role !== 'admin') {
      throw new ForbiddenError('Admin privileges required');
    }

    const raffle = await this.raffleRepository.findById(id);
    if (!raffle) {
      throw new RaffleNotFound();
    }

    // R9: No se elimina un sorteo REAL completado. Se puede eliminar: de prueba, cancelado, o activo sin girar.
    if (!raffle.isTest && raffle.status === 'completed') {
      throw new RaffleCannotBeDeleted();
    }

    await this.raffleRepository.deleteById(id);
    return { success: true };
  }
}
