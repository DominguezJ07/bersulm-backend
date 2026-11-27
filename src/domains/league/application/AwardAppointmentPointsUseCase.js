import { seasonFromDate } from '../domain/LeagueRules.js';

export class AwardAppointmentPointsUseCase {
  /**
   * @param {import('../domain/ILeagueEntryRepository').ILeagueEntryRepository} leagueEntryRepository
   * @param {import('../domain/ILeagueStandingRepository').ILeagueStandingRepository} leagueStandingRepository
   * @param {import('../../auth/domain/IUserRepository').IUserRepository} [userRepository]
   * @param {Function} [socketNotifier]
   */
  constructor(leagueEntryRepository, leagueStandingRepository, userRepository = null, socketNotifier = null) {
    this.leagueEntryRepository = leagueEntryRepository;
    this.leagueStandingRepository = leagueStandingRepository;
    this.userRepository = userRepository;
    this.socketNotifier = socketNotifier;
  }

  /**
   * @param {Object} params
   * @param {Object} params.appointment
   * @param {number} params.serviceLeaguePoints
   * @returns {Promise<{ awarded: number }>}
   */
  async execute({ appointment, serviceLeaguePoints }) {
    const points = Number(serviceLeaguePoints || 0);
    if (!points || points <= 0 || !appointment) {
      return { awarded: 0 };
    }

    const userId = appointment.userId?._id?.toString() || appointment.userId?.toString() || appointment.userId;
    if (!userId) {
      return { awarded: 0 };
    }

    // R5: Solo usuarios role 'client' y activos pueden recibir puntos
    if (this.userRepository) {
      const user = await this.userRepository.findById(userId);
      if (!user || user.role !== 'client' || user.isActive === false) {
        return { awarded: 0 };
      }
    }

    // R2: Temporada de appointment.date
    const season = seasonFromDate(appointment.date);
    const appointmentId = appointment._id?.toString() || appointment.id || appointment._id;

    const entry = {
      userId,
      season,
      points,
      source: 'appointment',
      appointmentId,
      label: `Cita completada · ${appointment.serviceName || 'Servicio'}`,
      createdAt: new Date()
    };

    // R3: Idempotencia - un error 11000 se ignora y devuelve null
    const created = await this.leagueEntryRepository.create(entry);
    if (!created) {
      return { awarded: 0 };
    }

    // R7: Actualizar caché atómica de league_standings
    const updatedStanding = await this.leagueStandingRepository.increment(season, userId, points, entry.createdAt);

    if (this.socketNotifier && updatedStanding) {
      this.socketNotifier(userId, { season, points: updatedStanding.points });
    }

    return { awarded: points };
  }
}
