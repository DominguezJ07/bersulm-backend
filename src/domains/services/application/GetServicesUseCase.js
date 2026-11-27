export class GetServicesUseCase {
  /**
   * @param {import('../domain/IServiceRepository').IServiceRepository} serviceRepository
   */
  constructor(serviceRepository) {
    this.serviceRepository = serviceRepository;
  }

  /**
   * @param {Object} [options]
   * @param {boolean} [options.includeInactive=false]
   * @returns {Promise<import('../domain/Service.entity').Service[]>}
   */
  async execute({ includeInactive = false } = {}) {
    const services = await this.serviceRepository.findAll();
    const filtered = includeInactive ? services : services.filter((service) => service.isActive);
    return filtered.sort((a, b) => a.order - b.order);
  }
}
