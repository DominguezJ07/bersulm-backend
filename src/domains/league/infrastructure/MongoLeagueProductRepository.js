import { LeagueProductModel } from './LeagueProductModel.js';
import { LeagueEntryModel } from './LeagueEntryModel.js';
import { ILeagueProductRepository } from '../domain/ILeagueProductRepository.js';

const productProjection = {
  name: 1,
  description: 1,
  price: 1,
  points: 1,
  isActive: 1,
  order: 1,
  createdAt: 1,
  updatedAt: 1,
  __v: 1,
  hasImage: {
    $or: [{ $ne: [{ $ifNull: ['$imageUrl', ''] }, ''] }, { $ne: [{ $ifNull: ['$image.url', ''] }, ''] }]
  }
};

export class MongoLeagueProductRepository extends ILeagueProductRepository {
  async create(data) {
    const product = await LeagueProductModel.create(data);
    return product.toObject();
  }

  async findById(id) {
    return LeagueProductModel.findById(id).select('-imageUrl -image.url').lean();
  }

  async findImageById(id) {
    return LeagueProductModel.findById(id).select('imageUrl image.url -_id').lean();
  }

  async findAll({ activeOnly = false } = {}) {
    const query = activeOnly ? { isActive: true } : {};
    return LeagueProductModel.find(query).sort({ order: 1, createdAt: -1 }).select(productProjection).lean();
  }

  async update(id, data) {
    return LeagueProductModel.findByIdAndUpdate(id, { $set: data }, { returnDocument: 'after' })
      .select(productProjection)
      .lean();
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
