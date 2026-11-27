import { jest } from '@jest/globals';
import { AddVisitUseCase } from '../../../src/domains/loyalty/application/AddVisitUseCase.js';

describe('AddVisitAtomic - AddVisitUseCase', () => {
  let useCase;
  let mockLoyaltyRepo;

  beforeEach(() => {
    mockLoyaltyRepo = {
      incrementVisit: jest.fn(),
      markRewardPendingIfReached: jest.fn(),
      findByUserId: jest.fn()
    };
    useCase = new AddVisitUseCase(mockLoyaltyRepo);
  });

  it('tarjeta existente sin version → suma 1 atómicamente', async () => {
    const userId = 'user_123';
    // Simula tarjeta existente que no tenía version y ahora suma 1
    const incrementedCard = {
      _id: 'card_1',
      userId,
      visits: 3,
      totalVisits: 3,
      version: 1,
      status: 'active'
    };

    mockLoyaltyRepo.incrementVisit.mockResolvedValue(incrementedCard);
    mockLoyaltyRepo.findByUserId.mockResolvedValue(incrementedCard);

    const result = await useCase.execute(userId);

    expect(mockLoyaltyRepo.incrementVisit).toHaveBeenCalledWith(userId);
    expect(mockLoyaltyRepo.markRewardPendingIfReached).not.toHaveBeenCalled();
    expect(mockLoyaltyRepo.findByUserId).toHaveBeenCalledWith(userId);
    expect(result.visits).toBe(3);
    expect(result.status).toBe('active');
  });

  it('sin tarjeta → la crea mediante upsert atómico con visits 1', async () => {
    const userId = 'user_new';
    const newCard = {
      _id: 'card_new',
      userId,
      visits: 1,
      totalVisits: 1,
      version: 1,
      status: 'active'
    };

    mockLoyaltyRepo.incrementVisit.mockResolvedValue(newCard);
    mockLoyaltyRepo.findByUserId.mockResolvedValue(newCard);

    const result = await useCase.execute(userId);

    expect(mockLoyaltyRepo.incrementVisit).toHaveBeenCalledWith(userId);
    expect(result.visits).toBe(1);
    expect(result.totalVisits).toBe(1);
    expect(result.status).toBe('active');
  });

  it('al llegar a 5 visitas → pasa a status reward_pending', async () => {
    const userId = 'user_loyal';
    const cardAtFive = {
      _id: 'card_5',
      userId,
      visits: 5,
      totalVisits: 10,
      version: 2,
      status: 'active'
    };
    const cardRewardPending = {
      ...cardAtFive,
      version: 3,
      status: 'reward_pending'
    };

    mockLoyaltyRepo.incrementVisit.mockResolvedValue(cardAtFive);
    mockLoyaltyRepo.markRewardPendingIfReached.mockResolvedValue(cardRewardPending);
    mockLoyaltyRepo.findByUserId.mockResolvedValue(cardRewardPending);

    const result = await useCase.execute(userId);

    expect(mockLoyaltyRepo.incrementVisit).toHaveBeenCalledWith(userId);
    expect(mockLoyaltyRepo.markRewardPendingIfReached).toHaveBeenCalledWith(userId);
    expect(result.status).toBe('reward_pending');
    expect(result.visits).toBe(5);
  });

  it('dos llamadas concurrentes → +2 visitas (no se pierde ninguna)', async () => {
    const userId = 'user_concurrent';
    let dbVisits = 1;
    let dbTotalVisits = 1;
    let dbVersion = 0;

    // Simula comportamiento de MongoDB $inc atómico
    mockLoyaltyRepo.incrementVisit.mockImplementation(async (uid) => {
      dbVisits += 1;
      dbTotalVisits += 1;
      dbVersion += 1;
      return {
        _id: 'card_concurrent',
        userId: uid,
        visits: dbVisits,
        totalVisits: dbTotalVisits,
        version: dbVersion,
        status: dbVisits >= 5 ? 'reward_pending' : 'active'
      };
    });

    mockLoyaltyRepo.findByUserId.mockImplementation(async (uid) => ({
      _id: 'card_concurrent',
      userId: uid,
      visits: dbVisits,
      totalVisits: dbTotalVisits,
      version: dbVersion,
      status: 'active'
    }));

    // Ejecución simultánea
    await Promise.all([useCase.execute(userId), useCase.execute(userId)]);

    expect(mockLoyaltyRepo.incrementVisit).toHaveBeenCalledTimes(2);
    expect(dbVisits).toBe(3); // 1 inicial + 2 llamadas = 3
    expect(dbTotalVisits).toBe(3);
  });
});
