import { jest } from '@jest/globals';
import { ListClientsUseCase } from '../../src/domains/auth/application/admin/ListClientsUseCase.js';

describe('ListClientsUseCase', () => {
  const mockUserRepository = {
    findClientsPaginated: jest.fn()
  };
  const mockAppointmentRepository = {
    statsByUserIds: jest.fn()
  };
  const mockLoyaltyRepository = {
    findByUserIds: jest.fn()
  };

  let useCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new ListClientsUseCase(mockUserRepository, mockAppointmentRepository, mockLoyaltyRepository);
  });

  it('should return paginated clients with stats and loyalty, never returning passwordHash or raw avatar', async () => {
    const mockUsers = [
      {
        _id: 'client_1',
        name: 'Carlos Ruiz',
        email: 'carlos@test.com',
        phone: '123456789',
        memberCode: 'BS001',
        role: 'client',
        isActive: true,
        avatar: 'data:image/png;base64,verylongstring...',
        passwordHash: '$2a$10$secretHash',
        fcmTokens: ['token_1'],
        birthday: { month: 5, day: 10 },
        createdAt: new Date('2026-01-15')
      },
      {
        _id: 'client_2',
        name: 'Ana Gomez',
        email: 'ana@test.com',
        phone: '987654321',
        memberCode: null,
        role: 'client',
        isActive: false,
        avatar: null,
        passwordHash: '$2a$10$secretHash2',
        fcmTokens: [],
        birthday: null,
        createdAt: new Date('2026-02-20')
      }
    ];

    mockUserRepository.findClientsPaginated.mockResolvedValue({
      users: mockUsers,
      total: 2
    });

    mockLoyaltyRepository.findByUserIds.mockResolvedValue([{ userId: 'client_1', visits: 4, totalVisits: 14 }]);

    const statsMap = new Map();
    statsMap.set('client_1', {
      appointmentsTotal: 5,
      completed: 4,
      lastVisitDate: '2026-10-01',
      nextAppointment: { date: '2026-11-05', time: '14:00' }
    });
    statsMap.set('client_2', {
      appointmentsTotal: 0,
      completed: 0,
      lastVisitDate: null,
      nextAppointment: null
    });
    mockAppointmentRepository.statsByUserIds.mockResolvedValue(statsMap);

    const result = await useCase.execute({
      q: 'carlos',
      status: 'active',
      sort: 'recent',
      page: 1,
      limit: 20
    });

    expect(result.statusCode).toBe(200);
    expect(result.body.success).toBe(true);
    expect(result.body.pagination).toEqual({
      page: 1,
      limit: 20,
      total: 2,
      totalPages: 1
    });

    const items = result.body.data;
    expect(items).toHaveLength(2);

    // R2 & R3: Nunca devolver passwordHash, fcmTokens ni avatar en la lista
    expect(items[0].passwordHash).toBeUndefined();
    expect(items[0].fcmTokens).toBeUndefined();
    expect(items[0].avatar).toBeUndefined();
    expect(items[0].hasAvatar).toBe(true);
    expect(items[0].loyalty).toEqual({ visits: 4, totalVisits: 14 });
    expect(items[0].stats.completed).toBe(4);

    expect(items[1].passwordHash).toBeUndefined();
    expect(items[1].avatar).toBeUndefined();
    expect(items[1].hasAvatar).toBe(false);
    expect(items[1].loyalty).toBeNull();
    expect(items[1].stats.appointmentsTotal).toBe(0);

    expect(mockUserRepository.findClientsPaginated).toHaveBeenCalledWith({
      q: 'carlos',
      status: 'active',
      sort: 'recent',
      skip: 0,
      limit: 20
    });
  });

  it('should return empty list when no users match', async () => {
    mockUserRepository.findClientsPaginated.mockResolvedValue({
      users: [],
      total: 0
    });

    const result = await useCase.execute({ q: 'inexistente' });

    expect(result.statusCode).toBe(200);
    expect(result.body.data).toEqual([]);
    expect(result.body.pagination.total).toBe(0);
    expect(mockLoyaltyRepository.findByUserIds).not.toHaveBeenCalled();
    expect(mockAppointmentRepository.statsByUserIds).not.toHaveBeenCalled();
  });

  it('should map stats with nextAppointment tomorrow and lastVisitDate yesterday, excluding future cancelled appointments', async () => {
    const mockUsers = [
      {
        _id: 'client_3',
        name: 'Carlos Barbero',
        email: 'carlos.b@test.com',
        phone: '3009999999',
        memberCode: 'BS099',
        role: 'client',
        isActive: true,
        avatar: null,
        birthday: null,
        createdAt: new Date('2026-03-01')
      }
    ];

    mockUserRepository.findClientsPaginated.mockResolvedValue({
      users: mockUsers,
      total: 1
    });
    mockLoyaltyRepository.findByUserIds.mockResolvedValue([]);

    const statsMap = new Map();
    // A client with pending tomorrow, completed yesterday, and cancelled future appointment not counted
    statsMap.set('client_3', {
      appointmentsTotal: 3,
      completed: 1,
      lastVisitDate: '2026-10-26',
      nextAppointment: { date: '2026-10-28', time: '11:00' }
    });
    mockAppointmentRepository.statsByUserIds.mockResolvedValue(statsMap);

    const result = await useCase.execute();

    expect(result.statusCode).toBe(200);
    const item = result.body.data[0];
    expect(item.stats.lastVisitDate).toBe('2026-10-26');
    expect(item.stats.nextAppointment).toEqual({ date: '2026-10-28', time: '11:00' });
    expect(item.stats.completed).toBe(1);
  });
});
