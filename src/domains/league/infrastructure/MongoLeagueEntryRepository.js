import { LeagueEntryModel } from './LeagueEntryModel.js';
import { ILeagueEntryRepository } from '../domain/ILeagueEntryRepository.js';

export class MongoLeagueEntryRepository extends ILeagueEntryRepository {
  /**
   * @param {Object} entry
   * @param {Object} [session]
   * @returns {Promise<Object|null>}
   */
  async create(entry, session = null) {
    try {
      const options = session ? { session } : {};
      const [created] = await LeagueEntryModel.create([entry], options);
      return created.toObject();
    } catch (err) {
      // R3: Si es error de duplicado (11000) por cita ya otorgada, es idempotente
      if (err.code === 11000) {
        return null;
      }
      throw err;
    }
  }

  /**
   * @param {string} season
   * @param {string} userId
   * @param {Object} [options]
   * @returns {Promise<{ entries: Object[], total: number, page: number, totalPages: number }>}
   */
  async findBySeasonAndUser(season, userId, { page = 1, limit = 20 } = {}) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const query = { userId };
    if (season) {
      query.season = season;
    }

    const [entries, total] = await Promise.all([
      LeagueEntryModel.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
      LeagueEntryModel.countDocuments(query)
    ]);

    return {
      entries,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1
    };
  }

  async findById(id) {
    return LeagueEntryModel.findById(id).lean();
  }

  async markReverted(id, revertId) {
    return LeagueEntryModel.findByIdAndUpdate(
      id,
      {
        $set: {
          revertedBy: revertId,
          revertedAt: new Date()
        }
      },
      { new: true }
    ).lean();
  }

  /**
   * Admin entries query populated with client name and admin name
   * @param {Object} [filter]
   * @param {string} [filter.season]
   * @param {string} [filter.userId]
   * @param {number} [filter.page=1]
   * @param {number} [filter.limit=20]
   */
  async findAdminEntries({ season, userId, page = 1, limit = 20 } = {}) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const query = {};
    if (season) query.season = season;
    if (userId) query.userId = userId;

    const [entries, total] = await Promise.all([
      LeagueEntryModel.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate('userId', 'name memberCode email phone')
        .populate('adminId', 'name email')
        .lean(),
      LeagueEntryModel.countDocuments(query)
    ]);

    const mapped = entries.map((e) => ({
      ...e,
      clientName: e.userId?.name || 'Cliente',
      clientMemberCode: e.userId?.memberCode || null,
      adminName: e.adminId?.name || null
    }));

    return {
      entries: mapped,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1
    };
  }

  /**
   * Reconstruye totales de la temporada agrupando por usuario
   * @param {string} season
   */
  async sumBySeason(season) {
    return LeagueEntryModel.aggregate([
      { $match: { season } },
      {
        $group: {
          _id: '$userId',
          totalPoints: { $sum: '$points' },
          lastPointAt: { $max: '$createdAt' }
        }
      },
      {
        $project: {
          userId: '$_id',
          totalPoints: 1,
          lastPointAt: 1,
          _id: 0
        }
      }
    ]);
  }
}
