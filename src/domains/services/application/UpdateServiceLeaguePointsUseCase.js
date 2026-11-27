import { ValidationError } from '../../../shared/domain/DomainError.js';
import { ServiceNotFound } from '../domain/ServiceErrors.js';

export class UpdateServiceLeaguePointsUseCase {
  /**
   * @param {import('../domain/IServiceRepository').IServiceRepository} serviceRepository
   */
  constructor(serviceRepository) {
    this.serviceRepository = serviceRepository;
  }

  /**
   * @param {Object} params
   * @param {string} params.serviceId
   * @param {number} params.leaguePoints
   * @returns {Promise<import('../domain/Service.entity').Service>}
   */
  async execute({ serviceId, leaguePoints }) {
    if (!Number.isInteger(leaguePoints) || leaguePoints < 0 || leaguePoints > 1000) {
      throw new ValidationError('Los puntos deben ser un entero entre 0 y 1000');
    }

    const updated = await this.serviceRepository.updateLeaguePoints(serviceId, leaguePoints);
    if (!updated) {
      throw new ServiceNotFound();
    }

    return updated;
  }
}
