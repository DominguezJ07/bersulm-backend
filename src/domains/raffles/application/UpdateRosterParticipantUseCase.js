import { ValidationError, ForbiddenError } from '../../../shared/domain/DomainError.js';
import { RosterNameTaken, RosterParticipantNotFound } from '../domain/RaffleErrors.js';
import { normalizeName } from '../domain/RosterRules.js';

export class UpdateRosterParticipantUseCase {
  /**
   * @param {import('../domain/IRosterRepository').IRosterRepository} rosterRepository
   */
  constructor(rosterRepository) {
    this.rosterRepository = rosterRepository;
  }

  async execute(id, { name, isActive } = {}, user) {
    if (!user || user.role !== 'admin') {
      throw new ForbiddenError('Admin privileges required');
    }

    const participant = await this.rosterRepository.findById(id);
    if (!participant) {
      throw new RosterParticipantNotFound();
    }

    const updateData = {};

    if (name !== undefined) {
      if (participant.userId) {
        throw new ValidationError('El nombre viene de la cuenta del cliente');
      }

      const trimmed = typeof name === 'string' ? name.trim() : '';
      if (trimmed.length < 2 || trimmed.length > 60) {
        throw new ValidationError('El nombre debe tener entre 2 y 60 caracteres');
      }

      const newKey = normalizeName(trimmed);
      if (newKey !== participant.nameKey) {
        const existingManual = await this.rosterRepository.findManualByNameKeys([newKey]);
        const otherWithSameKey = existingManual.find((p) => p._id.toString() !== id.toString());
        if (otherWithSameKey) {
          throw new RosterNameTaken('Ya existe un participante con ese nombre');
        }
        updateData.name = trimmed;
        updateData.nameKey = newKey;
      } else if (trimmed !== participant.name) {
        updateData.name = trimmed;
      }
    }

    if (isActive !== undefined) {
      updateData.isActive = Boolean(isActive);
    }

    if (Object.keys(updateData).length === 0) {
      return participant;
    }

    return await this.rosterRepository.updateById(id, updateData);
  }
}
