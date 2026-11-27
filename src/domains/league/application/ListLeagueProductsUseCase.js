export class ListLeagueProductsUseCase {
  /**
   * @param {import('../domain/ILeagueProductRepository').ILeagueProductRepository} leagueProductRepository
   */
  constructor(leagueProductRepository) {
    this.leagueProductRepository = leagueProductRepository;
  }

  /**
   * @param {Object} [options]
   * @param {boolean} [options.activeOnly=true]
   * @returns {Promise<Object[]>}
   */
  async execute({ activeOnly = true } = {}) {
    return this.leagueProductRepository.findAll({ activeOnly });
  }
}
