import { ValidationError, ForbiddenError } from '../../../shared/domain/DomainError.js';
import { RaffleNotFound, RaffleNotActive, RaffleAlreadyCompleted, InvalidRaffleDate } from '../domain/RaffleErrors.js';

export class UpdateRaffleUseCase {
  /**
   * @param {import('../domain/IRaffleRepository').IRaffleRepository} raffleRepository
   */
  constructor(raffleRepository) {
    this.raffleRepository = raffleRepository;
  }

  async execute(id, { name, description, raffleDate, isTest, images } = {}, user) {
    if (!user || user.role !== 'admin') {
      throw new ForbiddenError('Admin privileges required');
    }

    const raffle = await this.raffleRepository.findById(id);
    if (!raffle) {
      throw new RaffleNotFound();
    }

    if (raffle.status !== 'active') {
      throw new RaffleNotActive('Solo se pueden editar sorteos activos');
    }

    if (raffle.draw) {
      throw new RaffleAlreadyCompleted('El sorteo ya fue girado');
    }

    const updateData = {};

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
        throw new ValidationError('El nombre debe tener entre 2 y 80 caracteres');
      }
    }

    let targetDate;
    if (raffleDate !== undefined && raffleDate !== null && raffleDate !== '') {
      targetDate = new Date(raffleDate);
      if (isNaN(targetDate.getTime()) || targetDate.getTime() <= Date.now()) {
        throw new InvalidRaffleDate('La nueva fecha del sorteo debe ser futura');
      }
      updateData.raffleDate = targetDate;
    }

    if (isTest !== undefined) {
      updateData.isTest = isTest === true || isTest === 'true';
    }

    const updatedPrize = {
      name: name !== undefined ? name.trim() : raffle.prize?.name,
      description: description !== undefined ? description.trim() : raffle.prize?.description || '',
      images: Array.isArray(images) ? images : raffle.prize?.images || []
    };

    if (updatedPrize.images.length > 3) {
      throw new ValidationError('Máximo 3 imágenes');
    }

    updateData.prize = updatedPrize;

    return await this.raffleRepository.updateById(id, updateData);
  }
}
