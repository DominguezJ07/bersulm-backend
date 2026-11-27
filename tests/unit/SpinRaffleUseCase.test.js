import { jest } from '@jest/globals';
import { SpinRaffleUseCase } from '../../src/domains/raffles/application/SpinRaffleUseCase.js';
import {
  RaffleNotYetFinished,
  RaffleNoParticipants,
  RaffleAlreadyCompleted
} from '../../src/domains/raffles/domain/RaffleErrors.js';

describe('SpinRaffleUseCase', () => {
  const adminUser = { id: 'admin1', role: 'admin' };
  const mockRaffleRepository = {
    findById: jest.fn(),
    completeDraw: jest.fn()
  };
  const mockRosterRepository = {
    findActive: jest.fn()
  };

  let useCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new SpinRaffleUseCase(mockRaffleRepository, mockRosterRepository);
  });

  it('should throw RaffleNotYetFinished when spinning before raffleDate has passed', async () => {
    const futureRaffle = {
      _id: 'raffle_1',
      status: 'active',
      raffleDate: new Date(Date.now() + 600000)
    };
    mockRaffleRepository.findById.mockResolvedValue(futureRaffle);

    await expect(useCase.execute('raffle_1', adminUser)).rejects.toThrow(RaffleNotYetFinished);
  });

  it('should throw RaffleNoParticipants when active roster pool is empty', async () => {
    const pastRaffle = {
      _id: 'raffle_1',
      status: 'active',
      raffleDate: new Date(Date.now() - 60000)
    };
    mockRaffleRepository.findById.mockResolvedValue(pastRaffle);
    mockRosterRepository.findActive.mockResolvedValue([]);

    await expect(useCase.execute('raffle_1', adminUser)).rejects.toThrow(RaffleNoParticipants);
    await expect(useCase.execute('raffle_1', adminUser)).rejects.toThrow(
      'Agrega al menos un participante activo a la lista'
    );
  });

  it('should throw RaffleAlreadyCompleted when raffle is already completed', async () => {
    const completedRaffle = {
      _id: 'raffle_1',
      status: 'completed',
      raffleDate: new Date(Date.now() - 60000)
    };
    mockRaffleRepository.findById.mockResolvedValue(completedRaffle);

    await expect(useCase.execute('raffle_1', adminUser)).rejects.toThrow(RaffleAlreadyCompleted);
  });

  it('should successfully pick a winner, save winner with name, and complete draw', async () => {
    const readyRaffle = {
      _id: 'raffle_1',
      status: 'active',
      raffleDate: new Date(Date.now() - 60000)
    };
    const activeRoster = [
      { _id: 'p1', name: 'Ana López', userId: 'user_1', memberCode: 'BS012' },
      { _id: 'p2', name: 'Carlos Gomez', userId: null, memberCode: null }
    ];
    mockRaffleRepository.findById.mockResolvedValue(readyRaffle);
    mockRosterRepository.findActive.mockResolvedValue(activeRoster);

    const completedResult = {
      _id: 'raffle_1',
      status: 'completed',
      winner: { participantId: 'p1', name: 'Ana López', userId: 'user_1', memberCode: 'BS012' },
      winnerId: 'user_1',
      draw: {
        spunAt: new Date(),
        spunBy: 'admin1',
        winnerIndex: 0,
        poolSnapshot: [
          { participantId: 'p1', name: 'Ana López', memberCode: 'BS012' },
          { participantId: 'p2', name: 'Carlos Gomez', memberCode: null }
        ]
      }
    };
    mockRaffleRepository.completeDraw.mockResolvedValue(completedResult);

    const result = await useCase.execute('raffle_1', adminUser);

    expect(result.raffle).toBe(completedResult);
    expect(result.pool).toEqual([
      { participantId: 'p1', name: 'Ana López', userId: 'user_1', memberCode: 'BS012' },
      { participantId: 'p2', name: 'Carlos Gomez', userId: null, memberCode: null }
    ]);
    expect(mockRaffleRepository.completeDraw).toHaveBeenCalledTimes(1);
    expect(mockRaffleRepository.completeDraw).toHaveBeenCalledWith(
      'raffle_1',
      expect.objectContaining({
        winner: expect.objectContaining({ name: expect.any(String) }),
        draw: expect.objectContaining({
          spunBy: 'admin1',
          poolSnapshot: expect.arrayContaining([
            expect.objectContaining({ name: 'Ana López', memberCode: 'BS012' }),
            expect.objectContaining({ name: 'Carlos Gomez', memberCode: null })
          ])
        })
      })
    );
  });

  it('should handle concurrent spin race condition where only one wins and the second fails', async () => {
    const readyRaffle = {
      _id: 'raffle_1',
      status: 'active',
      raffleDate: new Date(Date.now() - 60000)
    };
    const activeRoster = [{ _id: 'p1', name: 'Ana López', userId: null }];
    mockRaffleRepository.findById.mockResolvedValue(readyRaffle);
    mockRosterRepository.findActive.mockResolvedValue(activeRoster);

    // First call succeeds, second call returns null because findOneAndUpdate({ status: 'active' }) found nothing
    mockRaffleRepository.completeDraw.mockResolvedValueOnce({ _id: 'raffle_1', status: 'completed' });
    mockRaffleRepository.completeDraw.mockResolvedValueOnce(null);

    const firstCall = await useCase.execute('raffle_1', adminUser);
    expect(firstCall.raffle.status).toBe('completed');

    await expect(useCase.execute('raffle_1', adminUser)).rejects.toThrow(RaffleAlreadyCompleted);
  });
});
