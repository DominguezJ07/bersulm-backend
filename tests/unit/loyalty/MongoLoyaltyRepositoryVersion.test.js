import { jest } from '@jest/globals';
import { MongoLoyaltyRepository } from '../../../src/domains/loyalty/infrastructure/MongoLoyaltyRepository.js';
import { LoyaltyCardModel } from '../../../src/domains/loyalty/infrastructure/LoyaltyCardModel.js';
import { LoyaltyCard } from '../../../src/domains/loyalty/domain/LoyaltyCard.entity.js';

describe('MongoLoyaltyRepository - Version Handling & Atomic Operations', () => {
  let repository;

  beforeEach(() => {
    repository = new MongoLoyaltyRepository();
    jest.restoreAllMocks();
  });

  it('update con card.version 0 construye la condición $or que acepta version 0 O campo inexistente', async () => {
    const card = new LoyaltyCard({
      _id: '507f1f77bcf86cd799439011',
      userId: '507f1f77bcf86cd799439099',
      visits: 2,
      totalVisits: 2,
      version: 0
    });

    const mockFindOneAndUpdate = jest.spyOn(LoyaltyCardModel, 'findOneAndUpdate').mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        _id: card._id,
        userId: card.userId,
        visits: 2,
        totalVisits: 2,
        version: 1,
        status: 'active',
        currentCycle: 1
      })
    });

    await repository.update(card);

    expect(mockFindOneAndUpdate).toHaveBeenCalled();
    const [query, updateOp] = mockFindOneAndUpdate.mock.calls[0];
    expect(query._id).toBe(card._id);
    expect(query.$or).toEqual([{ version: 0 }, { version: { $exists: false } }]);
    expect(updateOp.$inc).toEqual({ version: 1 });
  });

  it('update con card.version null construye la condición $or que acepta version 0 O campo inexistente', async () => {
    const card = new LoyaltyCard({
      _id: '507f1f77bcf86cd799439011',
      userId: '507f1f77bcf86cd799439099',
      visits: 2,
      totalVisits: 2,
      version: null
    });

    const mockFindOneAndUpdate = jest.spyOn(LoyaltyCardModel, 'findOneAndUpdate').mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        _id: card._id,
        userId: card.userId,
        visits: 2,
        totalVisits: 2,
        version: 1,
        status: 'active',
        currentCycle: 1
      })
    });

    await repository.update(card);

    const [query, updateOp] = mockFindOneAndUpdate.mock.calls[0];
    expect(query.$or).toEqual([{ version: 0 }, { version: { $exists: false } }]);
    expect(updateOp.$inc).toEqual({ version: 1 });
  });

  it('update con card.version > 0 usa { version: card.version } para control optimista estricto', async () => {
    const card = new LoyaltyCard({
      _id: '507f1f77bcf86cd799439011',
      userId: '507f1f77bcf86cd799439099',
      visits: 3,
      totalVisits: 3,
      version: 4
    });

    const mockFindOneAndUpdate = jest.spyOn(LoyaltyCardModel, 'findOneAndUpdate').mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        _id: card._id,
        userId: card.userId,
        visits: 3,
        totalVisits: 3,
        version: 5,
        status: 'active',
        currentCycle: 1
      })
    });

    await repository.update(card);

    const [query, updateOp] = mockFindOneAndUpdate.mock.calls[0];
    expect(query.version).toBe(4);
    expect(query.$or).toBeUndefined();
    expect(updateOp.$inc).toEqual({ version: 1 });
  });

  it('incrementVisit ejecuta findOneAndUpdate con $inc, $setOnInsert y upsert: true', async () => {
    const userId = '507f1f77bcf86cd799439099';
    const mockUpdateOne = jest.spyOn(LoyaltyCardModel, 'updateOne').mockResolvedValue({ modifiedCount: 1 });
    const mockFindOneAndUpdate = jest.spyOn(LoyaltyCardModel, 'findOneAndUpdate').mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        _id: '507f1f77bcf86cd799439011',
        userId,
        visits: 1,
        totalVisits: 1,
        version: 1,
        status: 'active',
        currentCycle: 1
      })
    });

    const result = await repository.incrementVisit(userId);

    expect(mockUpdateOne).toHaveBeenCalledWith({ userId, version: { $type: 'null' } }, { $set: { version: 0 } });
    expect(mockFindOneAndUpdate).toHaveBeenCalledWith(
      { userId },
      {
        $inc: { visits: 1, totalVisits: 1, version: 1 },
        $setOnInsert: { status: 'active', currentCycle: 1, claimedRewards: [] }
      },
      { new: true, upsert: true }
    );
    expect(result.visits).toBe(1);
    expect(result.version).toBe(1);
  });

  it('guarda una tarjeta nueva con version 0', async () => {
    const userId = '507f1f77bcf86cd799439099';
    jest.spyOn(LoyaltyCardModel.prototype, 'save').mockImplementation(async function () {
      return this;
    });

    const card = await repository.save(LoyaltyCard.create({ userId }));

    expect(card.version).toBe(0);
  });

  it('markRewardPendingIfReached ejecuta findOneAndUpdate con $gte, status $ne y $unset del minijuego', async () => {
    const userId = '507f1f77bcf86cd799439099';
    const mockFindOneAndUpdate = jest.spyOn(LoyaltyCardModel, 'findOneAndUpdate').mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        _id: '507f1f77bcf86cd799439011',
        userId,
        visits: 5,
        totalVisits: 5,
        version: 2,
        status: 'reward_pending',
        currentCycle: 1
      })
    });

    const result = await repository.markRewardPendingIfReached(userId, 5);

    expect(mockFindOneAndUpdate).toHaveBeenCalledWith(
      { userId, visits: { $gte: 5 }, status: { $ne: 'reward_pending' } },
      {
        $set: { status: 'reward_pending' },
        $unset: { rewardId: 1, rewardWon: 1, minigameCards: 1 },
        $inc: { version: 1 }
      },
      { new: true }
    );
    expect(result.status).toBe('reward_pending');
  });

  it('_mapToEntity preserva null si el documento no tiene el campo version', () => {
    const rawDoc = {
      _id: '507f1f77bcf86cd799439011',
      userId: '507f1f77bcf86cd799439099',
      visits: 2,
      totalVisits: 2,
      status: 'active',
      currentCycle: 1
    };

    const entity = repository._mapToEntity(rawDoc);
    expect(entity.version).toBeNull();
  });
});
