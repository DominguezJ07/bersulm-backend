import { NotFoundError, ConflictError } from '../../../shared/domain/DomainError.js';

export class RevertEntryUseCase {
  /**
   * @param {import('../domain/ILeagueEntryRepository').ILeagueEntryRepository} leagueEntryRepository
   * @param {import('../domain/ILeagueStandingRepository').ILeagueStandingRepository} leagueStandingRepository
   * @param {Function} [socketNotifier]
   */
  constructor(leagueEntryRepository, leagueStandingRepository, socketNotifier = null) {
    this.leagueEntryRepository = leagueEntryRepository;
    this.leagueStandingRepository = leagueStandingRepository;
    this.socketNotifier = socketNotifier;
  }

  /**
   * @param {Object} params
   * @param {string} params.entryId
   * @param {string} params.adminId
   * @returns {Promise<Object>}
   */
  async execute({ entryId, adminId }) {
    const entry = await this.leagueEntryRepository.findById(entryId);
    if (!entry) {
      throw new NotFoundError('Movimiento no encontrado');
    }

    if (entry.revertedBy) {
      throw new ConflictError('El movimiento ya fue revertido');
    }

    const compensatoryPoints = -entry.points;
    const labelDesc = entry.label || entry.reason || 'movimiento';
    const reason = `Reversión de ${labelDesc}`;

    const compensatoryEntry = {
      userId: entry.userId,
      season: entry.season,
      points: compensatoryPoints,
      source: 'manual',
      productId: entry.productId || null,
      label: reason,
      reason,
      adminId,
      createdAt: new Date()
    };

    const createdCompensatory = await this.leagueEntryRepository.create(compensatoryEntry);
    await this.leagueEntryRepository.markReverted(entryId, createdCompensatory._id);

    // Actualizar standings
    const updatedStanding = await this.leagueStandingRepository.increment(
      entry.season,
      entry.userId.toString(),
      compensatoryPoints,
      compensatoryEntry.createdAt
    );

    if (this.socketNotifier && updatedStanding) {
      this.socketNotifier(entry.userId.toString(), {
        season: entry.season,
        points: updatedStanding.points
      });
    }

    return {
      revertedEntryId: entry._id,
      compensatoryEntry: createdCompensatory,
      currentPoints: updatedStanding ? updatedStanding.points : 0
    };
  }
}
