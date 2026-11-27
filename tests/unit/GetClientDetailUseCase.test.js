import { jest } from '@jest/globals';
import { GetClientDetailUseCase } from '../../src/domains/auth/application/admin/GetClientDetailUseCase.js';
import { NotFoundError } from '../../src/shared/domain/DomainError.js';

describe('GetClientDetailUseCase', () => {
  const mockUserRepository = { findById: jest.fn() };
  const mockAppointmentRepository = {
    statsForUser: jest.fn(),
    findRecentByUser: jest.fn()
  };
  const mockLoyaltyRepository = { findByUserId: jest.fn() };
  const mockRosterRepository = { findByUserId: jest.fn() };
  const mockRaffleRepository = { findWinsByUserId: jest.fn() };
  const mockReviewRepository = { findByUser: jest.fn() };

  let useCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new GetClientDetailUseCase(
      mockUserRepository,
      mockAppointmentRepository,
      mockLoyaltyRepository,
      mockRosterRepository,
      mockRaffleRepository,
      mockReviewRepository
    );
  });

  it('should throw NotFoundError if client does not exist or has non-client role', async () => {
    mockUserRepository.findById.mockResolvedValueOnce(null);
    await expect(useCase.execute('unknown_id')).rejects.toThrow(NotFoundError);

    mockUserRepository.findById.mockResolvedValueOnce({
      _id: 'admin_1',
      role: 'admin'
    });
    await expect(useCase.execute('admin_1')).rejects.toThrow(NotFoundError);
  });

  it('should return complete ficha with user, stats, appointments, loyalty, raffles and reviews without passwordHash', async () => {
    mockUserRepository.findById.mockResolvedValue({
      _id: 'client_1',
      name: 'Mario Casas',
      email: 'mario@test.com',
      phone: '123456789',
      memberCode: 'BS012',
      role: 'client',
      isActive: true,
      avatar: 'https://cloudinary.com/avatar.jpg',
      passwordHash: '$2a$10$secretHash',
      fcmTokens: ['token_123'],
      birthday: { month: 8, day: 24 },
      createdAt: new Date('2026-03-01')
    });

    mockAppointmentRepository.statsForUser.mockResolvedValue({
      appointmentsTotal: 10,
      completed: 8,
      cancelled: 1,
      pending: 1,
      totalSpent: 240,
      lastVisitDate: '2026-10-15',
      nextAppointment: { date: '2026-11-02', time: '11:00' }
    });

    mockAppointmentRepository.findRecentByUser.mockResolvedValue([
      {
        _id: 'appt_1',
        date: '2026-10-15',
        time: '10:00',
        status: 'completed',
        serviceName: 'Corte Clásico',
        totalPrice: 30,
        discountReason: null
      }
    ]);

    mockLoyaltyRepository.findByUserId.mockResolvedValue({
      visits: 3,
      totalVisits: 13,
      currentCycle: 2,
      status: 'active',
      claimedRewards: [
        { rewardName: 'Corte Gratis', claimedAt: new Date('2026-08-01'), usedAt: new Date('2026-08-15') }
      ]
    });

    mockRosterRepository.findByUserId.mockResolvedValue({
      _id: 'roster_1',
      name: 'Mario Casas'
    });

    mockRaffleRepository.findWinsByUserId.mockResolvedValue([
      { raffleId: 'raffle_1', prizeName: 'Pomada Premium', spunAt: new Date('2026-09-30') }
    ]);

    mockReviewRepository.findByUser.mockResolvedValue([
      {
        _id: 'review_1',
        rating: 5,
        comment: 'Excelente servicio',
        status: 'approved',
        createdAt: new Date('2026-10-16')
      }
    ]);

    const result = await useCase.execute('client_1');

    // Verificación de user sin campos sensibles
    expect(result.user.passwordHash).toBeUndefined();
    expect(result.user.fcmTokens).toBeUndefined();
    expect(result.user._id).toBe('client_1');
    expect(result.user.name).toBe('Mario Casas');
    expect(result.user.memberCode).toBe('BS012');
    expect(result.user.avatar).toBe('https://cloudinary.com/avatar.jpg');

    // Verificación de secciones
    expect(result.stats.totalSpent).toBe(240);
    expect(result.appointments).toHaveLength(1);
    expect(result.loyalty.visits).toBe(3);
    expect(result.raffles).toEqual({
      inRoster: true,
      rosterParticipantId: 'roster_1',
      wins: [{ raffleId: 'raffle_1', prizeName: 'Pomada Premium', spunAt: expect.any(Date) }]
    });
    expect(result.reviews).toHaveLength(1);
    expect(result.reviews[0].comment).toBe('Excelente servicio');
  });
});
