import { RaffleModel } from './RaffleModel.js';
import { Raffle } from '../domain/Raffle.entity.js';
import { IRaffleRepository } from '../domain/IRaffleRepository.js';

export class MongoRaffleRepository extends IRaffleRepository {
  async findNextPublic() {
    const doc = await RaffleModel.findOne({ status: 'active', isTest: false }).sort({ raffleDate: 1 }).lean();
    return doc ? this._mapToRaffle(doc) : null;
  }

  async findCurrent() {
    return await this.findNextPublic();
  }

  async findAdmin({ status, isTest, skip = 0, limit = 20 } = {}) {
    const query = {};
    if (status) query.status = status;
    if (isTest !== undefined && isTest !== null && isTest !== '') {
      query.isTest = isTest === true || isTest === 'true';
    }

    const [docs, total] = await Promise.all([
      RaffleModel.find(query).sort({ raffleDate: -1 }).skip(skip).limit(limit).lean(),
      RaffleModel.countDocuments(query)
    ]);

    return { raffles: docs.map((d) => this._mapToRaffle(d)), total };
  }

  async findCompletedPublic({ skip = 0, limit = 10 } = {}) {
    const query = { status: 'completed', isTest: false };
    const [docs, total] = await Promise.all([
      RaffleModel.find(query).sort({ 'draw.spunAt': -1, raffleDate: -1 }).skip(skip).limit(limit).lean(),
      RaffleModel.countDocuments(query)
    ]);

    return { raffles: docs.map((d) => this._mapToRaffle(d)), total };
  }

  async findLastCompletedPublic() {
    const doc = await RaffleModel.findOne({ status: 'completed', isTest: false, winner: { $ne: null } })
      .sort({ 'draw.spunAt': -1, raffleDate: -1 })
      .select('winner.name winner.memberCode')
      .lean();
    return doc ? { raffleId: doc._id.toString(), winner: doc.winner } : null;
  }

  async findByMonth(month) {
    const doc = await RaffleModel.findOne({ month }).lean();
    return doc ? this._mapToRaffle(doc) : null;
  }

  async findById(id) {
    const doc = await RaffleModel.findById(id).lean();
    return doc ? this._mapToRaffle(doc) : null;
  }

  async findByIdWithParticipants(id) {
    return await this.findById(id);
  }

  async create(raffleData) {
    const doc = new RaffleModel(raffleData);
    const saved = await doc.save();
    return this._mapToRaffle(saved.toObject());
  }

  async updateById(id, data) {
    const updated = await RaffleModel.findByIdAndUpdate(id, { $set: data }, { new: true }).lean();
    return updated ? this._mapToRaffle(updated) : null;
  }

  async save(entity) {
    const raffle = new RaffleModel({
      month: entity.month,
      status: entity.status,
      isTest: entity.isTest || false,
      raffleDate: entity.raffleDate,
      winnerId: entity.winnerId,
      winner: entity.winner,
      draw: entity.draw,
      cancelledAt: entity.cancelledAt,
      cancelReason: entity.cancelReason,
      prize: entity.prize,
      participants: entity.participants,
      manualParticipants: (entity.manualParticipants || []).map((mp) => ({
        name: mp.name,
        userId: mp.userId || null,
        order: mp.order || 0
      }))
    });
    const saved = await raffle.save();
    return this._mapToRaffle(saved.toObject());
  }

  async update(raffle) {
    const updated = await RaffleModel.findByIdAndUpdate(
      raffle._id,
      {
        month: raffle.month,
        status: raffle.status,
        isTest: raffle.isTest,
        raffleDate: raffle.raffleDate,
        winnerId: raffle.winnerId,
        winner: raffle.winner,
        draw: raffle.draw,
        cancelledAt: raffle.cancelledAt,
        cancelReason: raffle.cancelReason,
        prize: raffle.prize,
        participants: raffle.participants,
        manualParticipants: (raffle.manualParticipants || []).map((mp) => ({
          name: mp.name,
          userId: mp.userId || null,
          order: mp.order || 0
        }))
      },
      { new: true }
    ).lean();
    return updated ? this._mapToRaffle(updated) : null;
  }

  async addParticipants(raffleId, entries) {
    const formattedEntries = entries.map((entry, index) => ({
      name: entry.name,
      userId: entry.userId || null,
      order: entry.order ?? index
    }));

    const updated = await RaffleModel.findByIdAndUpdate(
      raffleId,
      { $push: { manualParticipants: { $each: formattedEntries } } },
      { new: true }
    ).lean();

    return updated ? this._mapToRaffle(updated) : null;
  }

  async addManualParticipant(raffleId, participant) {
    return await this.addParticipants(raffleId, [participant]);
  }

  async removeParticipant(raffleId, participantId) {
    const updated = await RaffleModel.findByIdAndUpdate(
      raffleId,
      { $pull: { manualParticipants: { _id: participantId } } },
      { new: true }
    ).lean();

    return updated ? this._mapToRaffle(updated) : null;
  }

  async removeManualParticipant(raffleId, participantId) {
    return await this.removeParticipant(raffleId, participantId);
  }

  async completeDraw(raffleId, { winner, winnerId, draw }) {
    const updated = await RaffleModel.findOneAndUpdate(
      { _id: raffleId, status: 'active' },
      { $set: { status: 'completed', winner, winnerId, draw } },
      { new: true }
    ).lean();

    return updated ? this._mapToRaffle(updated) : null;
  }

  async getParticipantPool(raffleId) {
    const doc = await RaffleModel.findById(raffleId).select('manualParticipants').lean();
    if (!doc || !doc.manualParticipants) return [];

    return doc.manualParticipants.map((mp) => ({
      participantId: mp._id.toString(),
      name: mp.name,
      userId: mp.userId ? mp.userId.toString() : null
    }));
  }

  async getManualParticipants(raffleId) {
    return await this.getParticipantPool(raffleId);
  }

  async findAll({ skip = 0, limit = 20 } = {}) {
    return await this.findAdmin({ skip, limit });
  }

  async findCompleted({ skip = 0, limit = 10 } = {}) {
    return await this.findCompletedPublic({ skip, limit });
  }

  async deleteById(id) {
    await RaffleModel.findByIdAndDelete(id);
  }

  async findWinsByUserId(userId) {
    const docs = await RaffleModel.find({
      status: 'completed',
      isTest: false,
      $or: [{ 'winner.userId': userId }, { winnerId: userId }]
    })
      .sort({ 'draw.spunAt': -1, raffleDate: -1 })
      .lean();

    return docs.map((d) => ({
      raffleId: d._id.toString(),
      prizeName: d.prize?.name || '',
      spunAt: d.draw?.spunAt || d.raffleDate
    }));
  }

  _mapToRaffle(doc) {
    if (!doc) return null;
    return new Raffle({
      _id: doc._id.toString(),
      month: doc.month,
      status: doc.status,
      isTest: Boolean(doc.isTest),
      raffleDate: new Date(doc.raffleDate),
      winnerId: doc.winnerId?.toString() || null,
      winner: doc.winner
        ? {
            participantId: doc.winner.participantId?.toString() || null,
            name: doc.winner.name,
            userId: doc.winner.userId?.toString() || null,
            memberCode: doc.winner.memberCode || null
          }
        : null,
      draw: doc.draw
        ? {
            spunAt: doc.draw.spunAt,
            spunBy: doc.draw.spunBy?.toString() || null,
            winnerIndex: doc.draw.winnerIndex,
            poolSnapshot: (doc.draw.poolSnapshot || []).map((p) => ({
              participantId: p.participantId?.toString() || null,
              name: p.name,
              memberCode: p.memberCode || null
            }))
          }
        : null,
      cancelledAt: doc.cancelledAt || null,
      cancelReason: doc.cancelReason || null,
      prize: doc.prize || null,
      participants: (doc.participants || []).map((id) => id.toString()),
      manualParticipants: (doc.manualParticipants || []).map((mp) => ({
        _id: mp._id.toString(),
        name: mp.name,
        userId: mp.userId?.toString() || null,
        order: mp.order || 0
      })),
      createdAt: doc.createdAt
    });
  }
}
