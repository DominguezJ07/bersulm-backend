export class ListEntriesUseCase {
  /**
   * @param {import('../domain/ILeagueEntryRepository').ILeagueEntryRepository} leagueEntryRepository
   */
  constructor(leagueEntryRepository) {
    this.leagueEntryRepository = leagueEntryRepository;
  }

  /**
   * @param {Object} [params]
   * @param {string} [params.season]
   * @param {string} [params.userId]
   * @param {number} [params.page=1]
   * @param {number} [params.limit=20]
   * @returns {Promise<Object>}
   */
  async execute({ season = null, userId = null, page = 1, limit = 20 } = {}) {
    return this.leagueEntryRepository.findAdminEntries({
      season,
      userId,
      page,
      limit
    });
  }
}
