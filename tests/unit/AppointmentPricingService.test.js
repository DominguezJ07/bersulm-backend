import { jest } from '@jest/globals';
import { AppointmentPricingService } from '../../src/domains/appointments/application/AppointmentPricingService.js';
import { ServiceNotFound } from '../../src/domains/services/domain/ServiceErrors.js';

const mockUserRepository = {
  findById: jest.fn()
};

const mockServiceRepository = {
  findById: jest.fn()
};

const mockAppointmentRepository = {
  countBirthdayDiscountsByUserAndYear: jest.fn()
};

describe('AppointmentPricingService', () => {
  let service;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AppointmentPricingService({
      userRepository: mockUserRepository,
      serviceRepository: mockServiceRepository,
      appointmentRepository: mockAppointmentRepository
    });
  });

  it('should throw ServiceNotFound when service does not exist', async () => {
    mockServiceRepository.findById.mockResolvedValue(null);
    await expect(service.quote({ userId: 'u1', serviceId: 's1' })).rejects.toThrow(ServiceNotFound);
  });

  it('should apply birthday discount for corte on birthday', async () => {
    mockServiceRepository.findById.mockResolvedValue({ _id: 's1', category: 'corte', price: 100 });
    mockUserRepository.findById.mockResolvedValue({ _id: 'u1', birthday: { month: 1, day: 1 } });
    mockAppointmentRepository.countBirthdayDiscountsByUserAndYear.mockResolvedValue(0);

    // Mock today's date to 1st January
    const originalToday = Intl.DateTimeFormat;
    jest.spyOn(Intl, 'DateTimeFormat').mockImplementation((locale, options) => {
      return {
        formatToParts: () => [
          { type: 'year', value: '2026' },
          { type: 'literal', value: '-' },
          { type: 'month', value: '01' },
          { type: 'literal', value: '-' },
          { type: 'day', value: '01' }
        ]
      };
    });

    const result = await service.quote({ userId: 'u1', serviceId: 's1' });

    Intl.DateTimeFormat = originalToday;

    expect(result.originalPrice).toBe(100);
    expect(result.discountPercent).toBe(20);
    expect(result.discountAmount).toBe(20);
    expect(result.finalPrice).toBe(80);
    expect(result.reason).toBe('birthday');
    expect(result.birthdayDiscountYear).toBe(2026);
  });

  it('should not apply discount when already used this year', async () => {
    mockServiceRepository.findById.mockResolvedValue({ _id: 's1', category: 'corte', price: 100 });
    mockUserRepository.findById.mockResolvedValue({ _id: 'u1', birthday: { month: 1, day: 1 } });
    mockAppointmentRepository.countBirthdayDiscountsByUserAndYear.mockResolvedValue(1);

    jest.spyOn(Intl, 'DateTimeFormat').mockImplementation(() => ({
      formatToParts: () => [
        { type: 'year', value: '2026' },
        { type: 'literal', value: '-' },
        { type: 'month', value: '01' },
        { type: 'literal', value: '-' },
        { type: 'day', value: '01' }
      ]
    }));

    const result = await service.quote({ userId: 'u1', serviceId: 's1' });

    expect(result.discountPercent).toBe(0);
    expect(result.reason).toBeNull();
    expect(result.birthdayDiscountYear).toBeNull();
  });
});
