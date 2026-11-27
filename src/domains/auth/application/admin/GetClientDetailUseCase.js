import { NotFoundError } from '../../../../shared/domain/DomainError.js';
import { todayInTimezone } from '../../../../shared/domain/dateUtils.js';
import env from '../../../../config/env.js';

export class GetClientDetailUseCase {
  /**
   * @param {import('../../domain/IUserRepository').IUserRepository} userRepository
   * @param {import('../../../appointments/domain/IAppointmentRepository').IAppointmentRepository} appointmentRepository
   * @param {import('../../../loyalty/domain/ILoyaltyRepository').ILoyaltyRepository} loyaltyRepository
   * @param {import('../../../raffles/domain/IRosterRepository').IRosterRepository} rosterRepository
   * @param {import('../../../raffles/domain/IRaffleRepository').IRaffleRepository} raffleRepository
   * @param {import('../../../reviews/domain/IReviewRepository').IReviewRepository} reviewRepository
   */
  constructor(
    userRepository,
    appointmentRepository,
    loyaltyRepository,
    rosterRepository,
    raffleRepository,
    reviewRepository
  ) {
    this.userRepository = userRepository;
    this.appointmentRepository = appointmentRepository;
    this.loyaltyRepository = loyaltyRepository;
    this.rosterRepository = rosterRepository;
    this.raffleRepository = raffleRepository;
    this.reviewRepository = reviewRepository;
  }

  async execute(userId) {
    const user = await this.userRepository.findById(userId);
    if (!user || user.role !== 'client') {
      throw new NotFoundError('Cliente no encontrado');
    }

    const today = todayInTimezone(env.APP_TIMEZONE || 'America/Bogota');

    const [stats, appointments, loyaltyDoc, rosterParticipant, wins, reviews] = await Promise.all([
      this.appointmentRepository.statsForUser(userId, today.iso),
      this.appointmentRepository.findRecentByUser(userId, 20),
      this.loyaltyRepository.findByUserId(userId),
      this.rosterRepository.findByUserId(userId),
      this.raffleRepository.findWinsByUserId(userId),
      this.reviewRepository.findByUser(userId)
    ]);

    const loyalty = loyaltyDoc
      ? {
          visits: loyaltyDoc.visits || 0,
          totalVisits: loyaltyDoc.totalVisits || 0,
          currentCycle: loyaltyDoc.currentCycle || 1,
          status: loyaltyDoc.status || 'active',
          claimedRewards: (loyaltyDoc.claimedRewards || []).map((r) => ({
            rewardName: r.rewardName,
            claimedAt: r.claimedAt,
            usedAt: r.usedAt || null
          }))
        }
      : null;

    const raffles = {
      inRoster: Boolean(rosterParticipant),
      rosterParticipantId: rosterParticipant?._id ? rosterParticipant._id.toString() : null,
      wins: wins || []
    };

    return {
      user: {
        _id: user._id.toString(),
        name: user.name,
        email: user.email,
        phone: user.phone,
        memberCode: user.memberCode || null,
        role: user.role,
        isActive: user.isActive !== false,
        avatar: user.avatar || null,
        birthday: user.birthday || null,
        createdAt: user.createdAt
      },
      stats,
      appointments: appointments || [],
      loyalty,
      raffles,
      reviews: reviews || []
    };
  }
}
