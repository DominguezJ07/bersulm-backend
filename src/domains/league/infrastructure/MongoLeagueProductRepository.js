import { LeagueProductModel } from './LeagueProductModel.js';
import { LeagueEntryModel } from './LeagueEntryModel.js';
import { ILeagueProductRepository } from '../domain/ILeagueProductRepository.js';

export class MongoLeagueProductRepository extends ILeagueProductRepository {
  async create(data) {
    const product = await LeagueProductModel.create(data);
    return product.toObject();
  }

  async findById(id) {
    return LeagueProductModel.findById(id).lean();
  }

  async findAll({ activeOnly = false } = {}) {
    const query = activeOnly ? { isActive: true } : {};
    return LeagueProductModel.find(query).sort({ order: 1, createdAt: -1 }).lean();
  }

  async update(id, data) {
    return LeagueProductModel.findByIdAndUpdate(id, { $set: data }, { new: true }).lean();
  }

  async delete(id) {
    const res = await LeagueProductModel.findByIdAndDelete(id);
    return !!res;
  }

  async hasMovements(id) {
    const count = await LeagueEntryModel.countDocuments({ productId: id });
    return count > 0;
  }
}
