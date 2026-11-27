import { RosterParticipantModel } from './RosterParticipantModel.js';
import { IRosterRepository } from '../domain/IRosterRepository.js';

export class MongoRosterRepository extends IRosterRepository {
  constructor() {
    super();
    // Sincroniza los índices para eliminar el índice unique viejo en nameKey y aplicar los nuevos índices únicos parciales
    RosterParticipantModel.syncIndexes().catch(() => {});
  }

  _map(doc) {
    if (!doc) return null;
    return {
      _id: doc._id.toString(),
      name: doc.name,
      nameKey: doc.nameKey,
      userId: doc.userId ? doc.userId.toString() : null,
      memberCode: doc.memberCode || null,
      isActive: doc.isActive !== false,
      createdBy: doc.createdBy ? doc.createdBy.toString() : null,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt
    };
  }

  async findAll({ includeInactive = true } = {}) {
    const filter = includeInactive ? {} : { isActive: true };
    const docs = await RosterParticipantModel.find(filter).sort({ nameKey: 1 }).lean();
    return docs.map((doc) => ({
      _id: String(doc._id),
      name: doc.name,
      userId: doc.userId ? String(doc.userId) : null,
      memberCode: doc.memberCode || null,
      isActive: doc.isActive !== false,
      createdAt: doc.createdAt
    }));
  }

  async findActive() {
    const docs = await RosterParticipantModel.find({ isActive: true }).sort({ nameKey: 1 }).lean();
    return docs.map((d) => this._map(d));
  }

  async findById(id) {
    const doc = await RosterParticipantModel.findById(id).lean();
    return doc ? this._map(doc) : null;
  }

  async findByUserId(userId) {
    const doc = await RosterParticipantModel.findOne({ userId }).lean();
    return doc ? this._map(doc) : null;
  }

  async findRosterByUserId(userId) {
    return await this.findByUserId(userId);
  }

  async findByNameKeys(keys = []) {
    if (!keys || keys.length === 0) return [];
    const docs = await RosterParticipantModel.find({ nameKey: { $in: keys } }).lean();
    return docs.map((d) => this._map(d));
  }

  async findManualByNameKeys(keys = []) {
    if (!keys || keys.length === 0) return [];
    const docs = await RosterParticipantModel.find({
      userId: null,
      nameKey: { $in: keys }
    }).lean();
    return docs.map((d) => this._map(d));
  }

  async insertMany(entries = []) {
    if (!entries || entries.length === 0) return [];
    const created = await RosterParticipantModel.insertMany(entries);
    return created.map((doc) => this._map(doc.toObject ? doc.toObject() : doc));
  }

  async updateById(id, data) {
    const updated = await RosterParticipantModel.findByIdAndUpdate(id, { $set: data }, { new: true }).lean();
    return updated ? this._map(updated) : null;
  }

  async deleteById(id) {
    await RosterParticipantModel.findByIdAndDelete(id);
  }

  async countActive() {
    return await RosterParticipantModel.countDocuments({ isActive: true });
  }

  async countTotal() {
    return await RosterParticipantModel.countDocuments();
  }
}
