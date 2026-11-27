import { ApiResponse } from '../../../../shared/domain/ApiResponse.js';
import { todayInTimezone } from '../../../../shared/domain/dateUtils.js';
import env from '../../../../config/env.js';

export class ListClientsUseCase {
  /**
   * @param {import('../../domain/IUserRepository').IUserRepository} userRepository
   * @param {import('../../../appointments/domain/IAppointmentRepository').IAppointmentRepository} appointmentRepository
   * @param {import('../../../loyalty/domain/ILoyaltyRepository').ILoyaltyRepository} loyaltyRepository
   */
  constructor(userRepository, appointmentRepository, loyaltyRepository) {
    this.userRepository = userRepository;
    this.appointmentRepository = appointmentRepository;
    this.loyaltyRepository = loyaltyRepository;
  }

  async execute({ q, status = 'all', sort = 'recent', page = 1, limit = 20 } = {}) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const { users, total } = await this.userRepository.findClientsPaginated({
      q,
      status,
      sort,
      skip,
      limit: limitNum
    });

    if (!users || users.length === 0) {
      return ApiResponse.paginated([], pageNum, limitNum, total || 0);
    }

    const userIds = users.map((u) => String(u._id));
    const today = todayInTimezone(env.APP_TIMEZONE || 'America/Bogota');

    const [loyaltyCards, statsMap] = await Promise.all([
      this.loyaltyRepository.findByUserIds(userIds),
      this.appointmentRepository.statsByUserIds(userIds, today.iso)
    ]);

    const loyaltyMap = new Map();
    for (const card of loyaltyCards || []) {
      const uId = card.userId ? String(card.userId) : null;
      if (uId) {
        loyaltyMap.set(uId, {
          visits: card.visits,
          totalVisits: card.totalVisits
        });
      }
    }

    const items = users.map((user) => {
      const uId = String(user._id);
      const loyalty = loyaltyMap.get(uId) || null;
      const stats = (statsMap instanceof Map ? statsMap.get(uId) : statsMap?.[uId]) || {
        appointmentsTotal: 0,
        completed: 0,
        lastVisitDate: null,
        nextAppointment: null
      };

      return {
        _id: uId,
        name: user.name,
        email: user.email,
        phone: user.phone,
        memberCode: user.memberCode || null,
        role: user.role,
        isActive: user.isActive !== false,
        hasAvatar: Boolean(user.avatar && user.avatar.trim()),
        createdAt: user.createdAt,
        birthday: user.birthday || null,
        loyalty,
        stats
      };
    });

    return ApiResponse.paginated(items, pageNum, limitNum, total);
  }
}
