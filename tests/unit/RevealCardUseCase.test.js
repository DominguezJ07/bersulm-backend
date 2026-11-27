import { jest } from '@jest/globals';
import { RevealCardUseCase } from '../../src/domains/loyalty/application/RevealCardUseCase.js';
import { ConflictError, ValidationError } from '../../src/shared/domain/DomainError.js';
import {
  CardAlreadyRevealed,
  MinigameNotStarted,
  LoyaltyCardNotFound
} from '../../src/domains/loyalty/domain/LoyaltyErrors.js';

describe('RevealCardUseCase', () => {
  let useCase;
  let mockLoyaltyRepo;

  beforeEach(() => {
    mockLoyaltyRepo = {
      findByUserId: jest.fn(),
      update: jest.fn()
    };
    useCase = new RevealCardUseCase(mockLoyaltyRepo);
  });

  const createPendingCard = () => ({
    _id: 'card123',
    userId: 'user1',
    status: 'reward_pending',
    version: 0,
    visits: 5,
    currentCycle: 1,
    claimedRewards: [],
    minigameCards: Array.from({ length: 10 }, (_, i) => ({
      position: i,
      rewardId: `rew_${i}`,
      rewardName: `Premio ${i}`,
      isWinner: true,
      revealed: false
    }))
  });

  it('reveals card successfully on valid pending minigame', async () => {
    const card = createPendingCard();
    mockLoyaltyRepo.findByUserId.mockResolvedValue(card);
    mockLoyaltyRepo.update.mockResolvedValue({ ...card, status: 'reward_claimed' });

    const result = await useCase.execute('user1', 3);

    expect(result.won).toBe(true);
    expect(result.reward).toEqual({ id: 'rew_3', name: 'Premio 3' });
    expect(mockLoyaltyRepo.update).toHaveBeenCalledWith(expect.objectContaining({ status: 'reward_claimed' }), {
      status: 'reward_pending'
    });
  });

  it('dos reveals concurrentes → un solo premio (segundo intento falla con ConflictError 409)', async () => {
    const card1 = createPendingCard();
    const card2 = createPendingCard();

    // First call reads card
    mockLoyaltyRepo.findByUserId.mockResolvedValueOnce(card1);
    // Second concurrent call also reads the same card before first commit
    mockLoyaltyRepo.findByUserId.mockResolvedValueOnce(card2);

    // First update succeeds
    mockLoyaltyRepo.update.mockResolvedValueOnce({
      ...card1,
      status: 'reward_claimed',
      version: 1
    });

    // Second update fails because condition { status: 'reward_pending' } or version mismatch returns null -> ConflictError
    mockLoyaltyRepo.update.mockRejectedValueOnce(new ConflictError('La tarjeta cambió, intenta de nuevo'));

    // First reveal succeeds
    const firstReveal = await useCase.execute('user1', 2);
    expect(firstReveal.won).toBe(true);
    expect(firstReveal.reward.name).toBe('Premio 2');

    // Second concurrent reveal throws ConflictError
    let error;
    try {
      await useCase.execute('user1', 5);
    } catch (err) {
      error = err;
    }
    expect(error).toBeInstanceOf(ConflictError);
    expect(error.statusCode).toBe(409);
    expect(error.message).toBe('La tarjeta cambió, intenta de nuevo');
  });

  it('rejects invalid card index with ValidationError 400', async () => {
    await expect(useCase.execute('user1', -1)).rejects.toThrow(ValidationError);
    await expect(useCase.execute('user1', 10)).rejects.toThrow(ValidationError);
  });

  it('rejects if no reward is pending', async () => {
    mockLoyaltyRepo.findByUserId.mockResolvedValue({
      ...createPendingCard(),
      status: 'active'
    });

    await expect(useCase.execute('user1', 0)).rejects.toThrow('No hay premio pendiente');
  });

  it('rejects if card was already revealed', async () => {
    const card = createPendingCard();
    card.minigameCards[1].revealed = true;
    mockLoyaltyRepo.findByUserId.mockResolvedValue(card);

    await expect(useCase.execute('user1', 1)).rejects.toThrow(CardAlreadyRevealed);
  });

  it('rejects if minigame was not started', async () => {
    const card = createPendingCard();
    card.minigameCards = [];
    mockLoyaltyRepo.findByUserId.mockResolvedValue(card);

    await expect(useCase.execute('user1', 0)).rejects.toThrow(MinigameNotStarted);
  });

  it('rejects if loyalty card is not found', async () => {
    mockLoyaltyRepo.findByUserId.mockResolvedValue(null);

    await expect(useCase.execute('user1', 0)).rejects.toThrow(LoyaltyCardNotFound);
  });
});
