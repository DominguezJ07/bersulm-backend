import { LeagueStandingModel } from './LeagueStandingModel.js';
import { ILeagueStandingRepository } from '../domain/ILeagueStandingRepository.js';
import { maskName } from '../../../shared/domain/maskName.js';

export class MongoLeagueStandingRepository extends ILeagueStandingRepository {
  /**
   * Atomic increment on season standings (upsert)
   * @param {string} season
   * @param {string} userId
   * @param {number} points
   * @param {Date} [at]
   * @param {Object} [session]
   */
  async increment(season, userId, points, at = new Date(), session = null) {
    const options = { upsert: true, new: true, setDefaultsOnInsert: true };
    if (session) {
      options.session = session;
    }

    const updated = await LeagueStandingModel.findOneAndUpdate(
      { season, userId },
      {
        $inc: { points },
        $set: { lastPointAt: at }
      },
      options
    ).lean();

    return updated;
  }

  /**
   * Returns current season points for a user
   * @param {string} season
   * @param {string} userId
   * @returns {Promise<number>}
   */
  async getPoints(season, userId) {
    const standing = await LeagueStandingModel.findOne({ season, userId }).lean();
    return standing ? standing.points : 0;
  }

  /**
   * Returns public top leaderboard
   * @param {string} season
   * @param {number} [limit=20]
   * @returns {Promise<Array<{ position: number, userId: string, displayName: string, memberCode: string|null, points: number }>>}
   */
  async findTop(season, limit = 20) {
    const standings = await LeagueStandingModel.aggregate([
      { $match: { season } },
      { $sort: { points: -1, lastPointAt: 1 } },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          pipeline: [{ $project: { name: 1, memberCode: 1, role: 1, isActive: 1 } }],
          as: 'user'
        }
      },
      { $unwind: '$user' },
      {
        $match: {
          'user.role': 'client',
          'user.isActive': true
        }
      },
      { $limit: limit }
    ]);

    return standings.map((item, index) => ({
      position: index + 1,
      userId: item.userId.toString(),
      displayName: maskName(item.user.name),
      memberCode: item.user.memberCode || null,
      points: item.points
    }));
  }

  /**
   * Computes the real position of a user for the season
   * position = 1 + count({ season, $or: [{ points > p }, { points = p, lastPointAt < mine }] })
   * @param {string} season
   * @param {string} userId
   * @returns {Promise<{ position: number, points: number }|null>}
   */
  async findPosition(season, userId) {
    const standing = await LeagueStandingModel.findOne({ season, userId }).lean();
    if (!standing) return null;

    const countAhead = await LeagueStandingModel.aggregate([
      {
        $match: {
          season,
          userId: { $ne: standing.userId },
          $or: [
            { points: { $gt: standing.points } },
            { points: standing.points, lastPointAt: { $lt: standing.lastPointAt } }
          ]
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          pipeline: [{ $project: { role: 1, isActive: 1 } }],
          as: 'user'
        }
      },
      { $unwind: '$user' },
      {
        $match: {
          'user.role': 'client',
          'user.isActive': true
        }
      },
      { $count: 'ahead' }
    ]);

    const position = (countAhead[0]?.ahead || 0) + 1;
    return {
      position,
      points: standing.points
    };
  }

  /**
   * Replaces all standings for a season with the recalculated totals
   * @param {string} season
   * @param {Array<{ userId: string, totalPoints: number, lastPointAt: Date }>} totals
   * @returns {Promise<number>}
   */
  async replaceSeasonStandings(season, totals) {
    await LeagueStandingModel.deleteMany({ season });
    if (!totals || totals.length === 0) return 0;

    const docs = totals.map((t) => ({
      season,
      userId: t.userId,
      points: t.totalPoints,
      lastPointAt: t.lastPointAt || new Date()
    }));

    await LeagueStandingModel.insertMany(docs);
    return docs.length;
  }

  /**
   * Paginated admin standings view
   * @param {Object} options
   * @param {string} options.season
   * @param {string} [options.q]
   * @param {number} [options.page=1]
   * @param {number} [options.limit=20]
   */
  async findAdminStandings({ season, q = null, page = 1, limit = 20 }) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const pipeline = [
      { $match: { season } },
      { $sort: { points: -1, lastPointAt: 1 } },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' },
      {
        $match: {
          'user.role': 'client',
          'user.isActive': true
        }
      }
    ];

    if (q && q.trim()) {
      const qTrim = q.trim();
      pipeline.push({
        $match: {
          $or: [
            { 'user.name': { $regex: qTrim, $options: 'i' } },
            { 'user.memberCode': { $regex: qTrim, $options: 'i' } },
            { 'user.phone': { $regex: qTrim, $options: 'i' } }
          ]
        }
      });
    }

    const countPipeline = [...pipeline, { $count: 'total' }];
    const [countResult, results] = await Promise.all([
      LeagueStandingModel.aggregate(countPipeline),
      LeagueStandingModel.aggregate([...pipeline, { $skip: skip }, { $limit: limitNum }])
    ]);

    const total = countResult[0]?.total || 0;
    const standings = results.map((item, idx) => ({
      position: skip + idx + 1,
      userId: item.userId.toString(),
      name: item.user.name,
      memberCode: item.user.memberCode || null,
      phone: item.user.phone || null,
      points: item.points,
      lastPointAt: item.lastPointAt
    }));

    return {
      standings,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1
    };
  }
}
