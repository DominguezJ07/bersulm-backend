import { jest } from '@jest/globals';
import { GetRaffleHistoryUseCase } from '../../src/domains/raffles/application/GetRaffleHistoryUseCase.js';

describe('GetRaffleHistoryUseCase', () => {
  const mockRaffleRepository = {
    findCompletedPublic: jest.fn()
  };

  let useCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new GetRaffleHistoryUseCase(mockRaffleRepository);
  });

  it('should format winnerDisplayName with memberCode if present', async () => {
    mockRaffleRepository.findCompletedPublic.mockResolvedValue({
      raffles: [
        {
          _id: 'r1',
          prize: { name: 'Gift Card', images: ['img1.jpg'] },
          raffleDate: new Date('2026-10-31'),
          draw: { spunAt: new Date('2026-10-31T20:00:00Z'), poolSnapshot: [{}, {}] },
          winner: { name: 'Juan Pérez', memberCode: 'BS012' }
        },
        {
          _id: 'r2',
          prize: { name: 'Perfume', images: [] },
          raffleDate: new Date('2026-09-30'),
          draw: { spunAt: new Date('2026-09-30T20:00:00Z'), poolSnapshot: [{}] },
          winner: { name: 'Carlos Gómez', memberCode: null }
        }
      ],
      total: 2
    });

    const result = await useCase.execute({ page: 1, limit: 10 });

    expect(result.raffles).toHaveLength(2);
    expect(result.raffles[0].winnerDisplayName).toBe('Juan P. · BS012');
    expect(result.raffles[0].memberCode).toBe('BS012');
    expect(result.raffles[1].winnerDisplayName).toBe('Carlos G.');
    expect(result.raffles[1].memberCode).toBeNull();
  });
});
