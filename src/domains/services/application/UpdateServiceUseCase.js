import { ServiceNotFound } from '../domain/ServiceErrors.js';

export class UpdateServiceUseCase {
  /**
   * @param {import('../domain/IServiceRepository').IServiceRepository} serviceRepository
   */
  constructor(serviceRepository) {
    this.serviceRepository = serviceRepository;
  }

  /**
   * @param {string} id
   * @param {Partial<import('../domain/Service.entity').ServiceProps>} updateData
   * @returns {Promise<import('../domain/Service.entity').Service>}
   */
  async execute(id, updateData) {
    const service = await this.serviceRepository.findById(id);
    if (!service) {
      throw new ServiceNotFound();
    }

    const allowedFields = [
      'name',
      'description',
      'price',
      'durationMin',
      'icon',
      'category',
      'isActive',
      'order',
      'leaguePoints'
    ];

    for (const key of allowedFields) {
      if (updateData[key] !== undefined) {
        service[key] = updateData[key];
      }
    }
    service.updatedAt = new Date();

    return await this.serviceRepository.update(service);
  }
}
