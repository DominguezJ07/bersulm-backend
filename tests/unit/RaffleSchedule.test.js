import { jest } from '@jest/globals';
import { computeDefaultRaffleDate } from '../../src/domains/raffles/domain/RaffleSchedule.js';
import { GetNextRaffleUseCase } from '../../src/domains/raffles/application/GetNextRaffleUseCase.js';

describe('RaffleSchedule domain service', () => {
  it('case (a): 10 de octubre 2026 -> 31 oct 2026 19:00 -05:00', () => {
    const now = new Date('2026-10-10T12:00:00-05:00');
    const result = computeDefaultRaffleDate(now, { offset: '-05:00', hour: 19 });

    expect(result.toISOString()).toBe('2026-11-01T00:00:00.000Z');
    expect(result.getTime()).toBe(new Date('2026-10-31T19:00:00-05:00').getTime());
  });

  it('case (b): 31 oct 2026 a las 20:00 -05:00 -> 30 nov 2026 19:00 -05:00', () => {
    const now = new Date('2026-10-31T20:00:00-05:00');
    const result = computeDefaultRaffleDate(now, { offset: '-05:00', hour: 19 });

    expect(result.toISOString()).toBe('2026-12-01T00:00:00.000Z');
    expect(result.getTime()).toBe(new Date('2026-11-30T19:00:00-05:00').getTime());
  });

  it('case (c): 31 dic 2026 a las 20:00 -> 31 ene 2027 19:00 -05:00', () => {
    const now = new Date('2026-12-31T20:00:00-05:00');
    const result = computeDefaultRaffleDate(now, { offset: '-05:00', hour: 19 });

    expect(result.toISOString()).toBe('2027-02-01T00:00:00.000Z');
    expect(result.getTime()).toBe(new Date('2027-01-31T19:00:00-05:00').getTime());
  });

  it('case (d): febrero 2028 (bisiesto) -> 29 feb 2028 19:00 -05:00', () => {
    const now = new Date('2028-02-10T10:00:00-05:00');
    const result = computeDefaultRaffleDate(now, { offset: '-05:00', hour: 19 });

    expect(result.toISOString()).toBe('2028-03-01T00:00:00.000Z');
    expect(result.getTime()).toBe(new Date('2028-02-29T19:00:00-05:00').getTime());
  });

  it('should use default parameters when options are omitted', () => {
    const now = new Date('2026-06-15T12:00:00-05:00');
    const result = computeDefaultRaffleDate(now);

    expect(result.toISOString()).toBe('2026-07-01T00:00:00.000Z');
    expect(result.getTime()).toBe(new Date('2026-06-30T19:00:00-05:00').getTime());
  });
});

describe('GetNextRaffleUseCase', () => {
  const mockRaffleRepository = {
    findNextPublic: jest.fn(),
    findLastCompletedPublic: jest.fn()
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockRaffleRepository.findLastCompletedPublic.mockResolvedValue(null);
  });

  it('should return default raffle schedule when there is no active raffle', async () => {
    mockRaffleRepository.findNextPublic.mockResolvedValue(null);
    const useCase = new GetNextRaffleUseCase(mockRaffleRepository, { offset: '-05:00', hour: 19 });

    const now = new Date('2026-10-10T12:00:00-05:00');
    const result = await useCase.execute(now);

    expect(result).toEqual({
      raffleId: null,
      source: 'default',
      status: 'scheduled',
      raffleDate: '2026-11-01T00:00:00.000Z',
      countdown: Math.floor((new Date('2026-11-01T00:00:00.000Z').getTime() - now.getTime()) / 1000),
      prizeName: null,
      prizeDescription: null,
      prizeImage: null,
      latestWinner: null
    });
    expect(result.countdown).toBeGreaterThan(0);
  });

  it('should return active raffle information when active raffle exists', async () => {
    const activeRaffle = {
      _id: 'raffle_123',
      status: 'active',
      raffleDate: new Date('2026-10-25T19:00:00-05:00'),
      prize: {
        name: 'Corte Gratis y Producto',
        description: 'Premio especial',
        images: ['https://example.com/prize.jpg']
      }
    };
    mockRaffleRepository.findNextPublic.mockResolvedValue(activeRaffle);
    mockRaffleRepository.findLastCompletedPublic.mockResolvedValue({
      raffleId: 'raffle_122',
      winner: { name: 'Ana Torres', memberCode: 'BS012' }
    });
    const useCase = new GetNextRaffleUseCase(mockRaffleRepository, { offset: '-05:00', hour: 19 });

    const now = new Date('2026-10-20T12:00:00-05:00');
    const result = await useCase.execute(now);

    expect(result).toEqual({
      raffleId: 'raffle_123',
      source: 'raffle',
      status: 'scheduled',
      raffleDate: new Date('2026-10-25T19:00:00-05:00').toISOString(),
      countdown: Math.floor((new Date('2026-10-25T19:00:00-05:00').getTime() - now.getTime()) / 1000),
      prizeName: 'Corte Gratis y Producto',
      prizeDescription: 'Premio especial',
      prizeImage: 'https://example.com/prize.jpg',
      latestWinner: { raffleId: 'raffle_122', winnerDisplayName: 'Ana T. · BS012', memberCode: 'BS012' }
    });
    expect(result.countdown).toBeGreaterThan(0);
  });
});
