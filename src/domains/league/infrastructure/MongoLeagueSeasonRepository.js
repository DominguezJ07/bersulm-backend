import { LeagueSeasonModel } from './LeagueSeasonModel.js';
import { ILeagueSeasonRepository } from '../domain/ILeagueSeasonRepository.js';

export class MongoLeagueSeasonRepository extends ILeagueSeasonRepository {
  async findBySeason(season) {
    return LeagueSeasonModel.findOne({ season }).lean();
  }

  async findOrCreate(season) {
    const existing = await this.findBySeason(season);
    if (existing) {
      return existing;
    }

    try {
      const created = await LeagueSeasonModel.findOneAndUpdate(
        { season },
        {
          $setOnInsert: {
            season,
            prizes: [],
            status: 'open',
            winners: [],
            closedAt: null,
            closedBy: null
          }
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      ).lean();
      return created;
    } catch (error) {
      if (error.code !== 11000) throw error;
      const concurrentSeason = await this.findBySeason(season);
      if (!concurrentSeason) throw error;
      return concurrentSeason;
    }
  }

  async updatePrizes(season, prizes) {
    return LeagueSeasonModel.findOneAndUpdate(
      { season },
      { $set: { prizes } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean();
  }

  async closeSeason(season, { winners, closedBy, closedAt = new Date(), reopenedAt = null }) {
    return LeagueSeasonModel.findOneAndUpdate(
      { season, status: { $ne: 'closed' }, reopenedAt },
      {
        $set: {
          status: 'closed',
          winners,
          closedBy,
          closedAt
        }
      },
      { new: true }
    ).lean();
  }

  async reopenSeason(season, { reopenedBy, reopenedAt = new Date() }) {
    return LeagueSeasonModel.findOneAndUpdate(
      { season, status: 'closed' },
      { $set: { status: 'open', winners: [], closedAt: null, reopenedAt, reopenedBy } },
      { returnDocument: 'after' }
    ).lean();
  }

  async findLastClosed() {
    return LeagueSeasonModel.findOne({ status: 'closed' }).sort({ season: -1 }).lean();
  }
}
