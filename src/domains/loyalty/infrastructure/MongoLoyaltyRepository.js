import { LoyaltyCardModel } from './LoyaltyCardModel.js';
import { LoyaltyCard } from '../domain/LoyaltyCard.entity.js';
import { ILoyaltyRepository } from '../domain/ILoyaltyRepository.js';
import { ConflictError } from '../../../shared/domain/DomainError.js';

export class MongoLoyaltyRepository extends ILoyaltyRepository {
  async findByUserId(userId) {
    const doc = await LoyaltyCardModel.findOne({ userId }).lean();
    return doc ? this._mapToEntity(doc) : null;
  }

  async findById(id) {
    const doc = await LoyaltyCardModel.findById(id).lean();
    return doc ? this._mapToEntity(doc) : null;
  }

  async save(card) {
    const doc = new LoyaltyCardModel({
      userId: card.userId,
      visits: card.visits,
      totalVisits: card.totalVisits,
      status: card.status,
      currentCycle: card.currentCycle,
      rewardId: card.rewardId,
      rewardWon: card.rewardWon,
      claimedAt: card.claimedAt,
      claimedRewards: card.claimedRewards,
      minigameCards: card.minigameCards,
      version: card.version ?? 0
    });
    const saved = await doc.save();
    return this._mapToEntity(saved.toObject());
  }

  async update(card, extraConditions = {}) {
    const updateData = {
      visits: card.visits,
      totalVisits: card.totalVisits,
      status: card.status,
      currentCycle: card.currentCycle,
      rewardId: card.rewardId,
      rewardWon: card.rewardWon,
      claimedAt: card.claimedAt,
      claimedRewards: card.claimedRewards
    };

    if (card.minigameCards) {
      updateData.minigameCards = card.minigameCards;
    }

    const updateOp = card.minigameCards
      ? { $set: updateData, $inc: { version: 1 } }
      : { $set: updateData, $unset: { minigameCards: 1 }, $inc: { version: 1 } };

    const query = { _id: card._id, ...extraConditions };
    if (card.version === null || card.version === undefined || card.version === 0) {
      query.$or = [{ version: card.version ?? 0 }, { version: { $exists: false } }];
    } else if (card.version > 0) {
      query.version = card.version;
    }

    const updated = await LoyaltyCardModel.findOneAndUpdate(query, updateOp, { new: true }).lean();
    if (!updated) {
      throw new ConflictError('La tarjeta cambió, intenta de nuevo');
    }
    return this._mapToEntity(updated);
  }

  async useReward(userId, rewardId) {
    const updated = await LoyaltyCardModel.findOneAndUpdate(
      {
        userId,
        claimedRewards: {
          $elemMatch: { rewardId, usedAt: null }
        }
      },
      {
        $set: {
          'claimedRewards.$[elem].usedAt': new Date()
        },
        $inc: { version: 1 }
      },
      {
        arrayFilters: [{ 'elem.rewardId': rewardId, 'elem.usedAt': null }],
        new: true
      }
    ).lean();

    return updated ? this._mapToEntity(updated) : null;
  }

  async addVisit(userId) {
    const doc = await LoyaltyCardModel.findOneAndUpdate(
      { userId },
      { $inc: { visits: 1, totalVisits: 1 } },
      { new: true }
    ).lean();
    return doc ? this._mapToEntity(doc) : null;
  }

  async resetCard(userId) {
    const doc = await LoyaltyCardModel.findOneAndUpdate(
      { userId },
      {
        $set: { visits: 0, status: 'active', currentCycle: 1, rewardId: null, rewardWon: null, claimedAt: null },
        $unset: { minigameCards: 1 }
      },
      { new: true }
    ).lean();
    return doc ? this._mapToEntity(doc) : null;
  }

  async incrementVisit(userId) {
    // MongoDB no puede incrementar una versión guardada como null.
    await LoyaltyCardModel.updateOne({ userId, version: { $type: 'null' } }, { $set: { version: 0 } });

    const doc = await LoyaltyCardModel.findOneAndUpdate(
      { userId },
      {
        $inc: { visits: 1, totalVisits: 1, version: 1 },
        $setOnInsert: { status: 'active', currentCycle: 1, claimedRewards: [] }
      },
      { new: true, upsert: true }
    ).lean();
    return this._mapToEntity(doc);
  }

  async markRewardPendingIfReached(userId, threshold = 5) {
    const doc = await LoyaltyCardModel.findOneAndUpdate(
      { userId, visits: { $gte: threshold }, status: { $ne: 'reward_pending' } },
      {
        $set: { status: 'reward_pending' },
        $unset: { rewardId: 1, rewardWon: 1, minigameCards: 1 },
        $inc: { version: 1 }
      },
      { new: true }
    ).lean();
    return doc ? this._mapToEntity(doc) : null;
  }

  _mapToEntity(doc) {
    return new LoyaltyCard({
      _id: doc._id.toString(),
      userId: doc.userId.toString(),
      visits: doc.visits,
      totalVisits: doc.totalVisits,
      status: doc.status,
      currentCycle: doc.currentCycle,
      rewardId: doc.rewardId?.toString(),
      rewardWon: doc.rewardWon,
      claimedAt: doc.claimedAt,
      claimedRewards: (doc.claimedRewards || []).map((r) => ({
        rewardId: r.rewardId?.toString(),
        rewardName: r.rewardName,
        claimedAt: r.claimedAt,
        usedAt: r.usedAt || null
      })),
      createdAt: doc.createdAt,
      minigameCards: doc.minigameCards,
      version: doc.version ?? null
    });
  }

  async findByUserIds(userIds = []) {
    if (!userIds || userIds.length === 0) return [];
    const docs = await LoyaltyCardModel.find({ userId: { $in: userIds } }).lean();
    return docs.map((d) => this._mapToEntity(d));
  }
}
