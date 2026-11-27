import { ValidationError, ForbiddenError } from '../../../shared/domain/DomainError.js';
import { InvalidRaffleDate } from '../domain/RaffleErrors.js';

export class CreateRaffleUseCase {
  /**
   * @param {import('../domain/IRaffleRepository').IRaffleRepository} raffleRepository
   */
  constructor(raffleRepository) {
    this.raffleRepository = raffleRepository;
  }

  async execute({ name, description = '', raffleDate, durationMinutes, isTest = false, images = [] } = {}, user) {
    if (!user || user.role !== 'admin') {
      throw new ForbiddenError('Admin privileges required');
    }

    if (!name || typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
      throw new ValidationError('El nombre debe tener entre 2 y 80 caracteres');
    }

    const hasRaffleDate = raffleDate !== undefined && raffleDate !== null && raffleDate !== '';
    const hasDuration = durationMinutes !== undefined && durationMinutes !== null && durationMinutes !== '';

    if ((hasRaffleDate && hasDuration) || (!hasRaffleDate && !hasDuration)) {
      throw new ValidationError('Debes especificar exactamente uno: raffleDate o durationMinutes');
    }

    let targetDate;
    if (hasDuration) {
      const mins = Number(durationMinutes);
      if (!Number.isFinite(mins) || mins < 1 || mins > 89280) {
        throw new ValidationError('durationMinutes debe ser entre 1 y 89280');
      }
      targetDate = new Date(Date.now() + mins * 60 * 1000);
    } else {
      targetDate = new Date(raffleDate);
      if (isNaN(targetDate.getTime()) || targetDate.getTime() < Date.now() + 60000) {
        throw new InvalidRaffleDate('La fecha del sorteo debe ser al menos 1 minuto en el futuro');
      }
    }

    const prizeImages = Array.isArray(images) ? images : [];
    if (prizeImages.length > 3) {
      throw new ValidationError('Máximo 3 imágenes');
    }

    const isTestFlag = isTest === true || isTest === 'true';
    const month = `RAFFLE-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const raffleData = {
      month,
      status: 'active',
      isTest: isTestFlag,
      raffleDate: targetDate,
      prize: {
        name: name.trim(),
        description: description ? description.trim() : '',
        images: prizeImages
      },
      participants: [],
      manualParticipants: [],
      winner: null,
      winnerId: null,
      draw: null,
      createdAt: new Date()
    };

    return await this.raffleRepository.create(raffleData);
  }
}
