import { jest } from '@jest/globals';
import { AppointmentPricingService } from '../../src/domains/appointments/application/AppointmentPricingService.js';
import { GetBirthdayPerkUseCase } from '../../src/domains/appointments/application/GetBirthdayPerkUseCase.js';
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

  afterEach(() => jest.restoreAllMocks());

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
    jest.spyOn(Intl, 'DateTimeFormat').mockImplementation(() => {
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

  describe('descuento para la fecha de la cita', () => {
    beforeEach(() => {
      mockServiceRepository.findById.mockResolvedValue({ _id: 's1', category: 'corte', price: 100 });
      mockUserRepository.findById.mockResolvedValue({ birthday: { month: 1, day: 1 } });
      mockAppointmentRepository.countBirthdayDiscountsByUserAndYear.mockResolvedValue(0);
    });

    it('cobra el precio completo con fecha distinta cuando el cliente no solicita el descuento', async () => {
      const quote = await service.quote({ userId: 'u1', serviceId: 's1', date: '2027-01-02' });
      expect(quote).toMatchObject({ finalPrice: 100, discountPercent: 0, birthdayDiscountYear: null });
      expect(mockUserRepository.findById).not.toHaveBeenCalled();
    });

    it('rechaza un descuento solicitado para una fecha que no coincide con el cumpleaños', async () => {
      const request = { userId: 'u1', serviceId: 's1', date: '2027-01-02', applyBirthdayDiscount: true };
      await expect(service.quote(request)).rejects.toMatchObject({ statusCode: 400 });
    });

    it('usa el año de la cita y rechaza el segundo descuento en ese año', async () => {
      const request = { userId: 'u1', serviceId: 's1', date: '2027-01-01', applyBirthdayDiscount: true };
      mockAppointmentRepository.countBirthdayDiscountsByUserAndYear.mockResolvedValueOnce(0).mockResolvedValueOnce(1);

      await expect(service.quote(request)).resolves.toMatchObject({ finalPrice: 80, birthdayDiscountYear: 2027 });
      await expect(service.quote(request)).rejects.toMatchObject({
        statusCode: 400,
        message: 'Ya usaste tu descuento de cumpleaños este año'
      });
      expect(mockAppointmentRepository.countBirthdayDiscountsByUserAndYear).toHaveBeenCalledWith('u1', 2027);
    });

    it('informa elegibilidad y uso para la fecha solicitada', async () => {
      const perk = new GetBirthdayPerkUseCase(mockUserRepository, mockAppointmentRepository);

      await expect(perk.execute({ userId: 'u1', date: '2027-01-01' })).resolves.toEqual({
        eligibleForDate: true,
        available: true,
        discountPercent: 20,
        eligibleCategories: ['corte'],
        usedThisYear: false
      });

      mockAppointmentRepository.countBirthdayDiscountsByUserAndYear.mockResolvedValue(1);
      await expect(perk.execute({ userId: 'u1', date: '2027-01-02' })).resolves.toMatchObject({
        eligibleForDate: false,
        available: false,
        usedThisYear: true
      });
    });
  });
});
