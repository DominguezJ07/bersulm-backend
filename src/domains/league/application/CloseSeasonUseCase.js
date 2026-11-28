import { currentSeason, mapLeagueWinners } from '../domain/LeagueRules.js';
import { LeagueValidationError } from '../domain/LeagueErrors.js';
import { ConflictError } from '../../../shared/domain/DomainError.js';

export class CloseSeasonUseCase {
  /**
   * @param {import('../domain/ILeagueSeasonRepository').ILeagueSeasonRepository} leagueSeasonRepository
   * @param {import('../domain/ILeagueStandingRepository').ILeagueStandingRepository} leagueStandingRepository
   * @param {import('../../auth/domain/IUserRepository').IUserRepository} userRepository
   */
  constructor(leagueSeasonRepository, leagueStandingRepository, userRepository) {
    this.leagueSeasonRepository = leagueSeasonRepository;
    this.leagueStandingRepository = leagueStandingRepository;
    this.userRepository = userRepository;
  }

  /**
   * @param {Object} params
   * @param {string} params.season
   * @param {boolean} [params.force=false]
   * @param {string} params.adminId
   * @returns {Promise<Object>}
   */
  async execute({ season, force = false, adminId }) {
    if (!season || !/^\d{4}-(0[1-9]|1[0-2])$/.test(season)) {
      throw new LeagueValidationError('Formato de temporada inválido (debe ser YYYY-MM)');
    }

    const current = currentSeason();
    if (!force && season >= current) {
      throw new LeagueValidationError('No puedes cerrar una temporada que aún no ha terminado');
    }

    const seasonDoc = await this.leagueSeasonRepository.findOrCreate(season);
    if (seasonDoc.status === 'closed') {
      throw new ConflictError('La temporada ya se encuentra cerrada');
    }

    // Top 3 de la temporada con las mismas reglas de desempate y elegibilidad (client + active)
    const top3 = await this.leagueStandingRepository.findTop(season, 3);

    const winners = await Promise.all(
      top3.map(async (item) => {
        const user = await this.userRepository.findById(item.userId);
        return {
          position: item.position,
          userId: item.userId,
          name: user ? user.name : item.displayName,
          memberCode: item.memberCode || user?.memberCode || null,
          points: item.points
        };
      })
    );

    const closed = await this.leagueSeasonRepository.closeSeason(season, {
      winners,
      closedBy: adminId,
      closedAt: new Date(),
      reopenedAt: seasonDoc.reopenedAt ?? null
    });
    if (!closed) throw new ConflictError('La temporada ya fue actualizada');

    return { ...closed, winners: mapLeagueWinners(closed.winners) };
  }
}
