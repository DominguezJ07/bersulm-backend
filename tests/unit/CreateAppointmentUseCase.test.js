import { jest } from '@jest/globals';
import { CreateAppointmentUseCase } from '../../src/domains/appointments/application/CreateAppointmentUseCase.js';
import { ValidationError } from '../../src/shared/domain/DomainError.js';
import { ServiceNotFound } from '../../src/domains/services/domain/ServiceErrors.js';
import { nowInTimezone } from '../../src/shared/domain/timezone.js';

describe('CreateAppointmentUseCase', () => {
  let useCase;
  let mockAppointmentRepo;
  let mockServiceRepo;
  let mockPricingService;

  beforeEach(() => {
    mockAppointmentRepo = {
      findByDate: jest.fn().mockResolvedValue([]),
      findBlockedSlots: jest.fn().mockResolvedValue([]),
      create: jest.fn().mockImplementation((data) => Promise.resolve({ _id: 'app123', ...data }))
    };

    mockServiceRepo = {
      findById: jest.fn().mockResolvedValue({
        _id: '507f1f77bcf86cd799439011',
        name: 'Corte Clásico',
        price: 25000,
        isActive: true
      })
    };

    mockPricingService = {
      quote: jest.fn().mockResolvedValue({
        originalPrice: 25000,
        discountPercent: 0,
        finalPrice: 25000,
        reason: 'none',
        birthdayDiscountYear: null
      })
    };

    useCase = new CreateAppointmentUseCase(mockAppointmentRepo, mockServiceRepo, mockPricingService);
  });

  it('rejects invalid slot time "03:00" with ValidationError 400', async () => {
    await expect(
      useCase.execute({
        userId: '507f1f77bcf86cd799439012',
        serviceId: '507f1f77bcf86cd799439011',
        date: '2027-01-01',
        time: '03:00'
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      useCase.execute({
        userId: '507f1f77bcf86cd799439012',
        serviceId: '507f1f77bcf86cd799439011',
        date: '2027-01-01',
        time: '03:00'
      })
    ).rejects.toMatchObject({
      message: 'Horario no válido',
      statusCode: 400
    });
  });

  it('rejects appointments in the past with 400', async () => {
    await expect(
      useCase.execute({
        userId: '507f1f77bcf86cd799439012',
        serviceId: '507f1f77bcf86cd799439011',
        date: '2020-01-01',
        time: '10:00'
      })
    ).rejects.toMatchObject({
      message: 'No puedes reservar en un horario pasado',
      statusCode: 400
    });
  });

  it('rejects appointments today if slot time is <= now + 15 min with 400', async () => {
    const { date: todayDate, time: nowTime } = nowInTimezone('America/Bogota');
    const [h] = nowTime.split(':').map(Number);
    // An earlier hour or exact current hour slot
    const pastSlotTime = `${String(Math.max(0, h - 2)).padStart(2, '0')}:00`;

    await expect(
      useCase.execute({
        userId: '507f1f77bcf86cd799439012',
        serviceId: '507f1f77bcf86cd799439011',
        date: todayDate,
        time: pastSlotTime
      })
    ).rejects.toMatchObject({
      statusCode: 400
    });
  });

  it('rejects reservations more than 60 days in advance with 400', async () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 90);
    const dateStr = futureDate.toISOString().slice(0, 10);

    await expect(
      useCase.execute({
        userId: '507f1f77bcf86cd799439012',
        serviceId: '507f1f77bcf86cd799439011',
        date: dateStr,
        time: '10:00'
      })
    ).rejects.toMatchObject({
      message: 'No puedes reservar con más de 60 días de anticipación',
      statusCode: 400
    });
  });

  it('rejects when service does not exist with ServiceNotFound 404', async () => {
    mockServiceRepo.findById.mockResolvedValue(null);

    await expect(
      useCase.execute({
        userId: '507f1f77bcf86cd799439012',
        serviceId: '507f1f77bcf86cd799439099',
        date: '2027-01-01',
        time: '10:00'
      })
    ).rejects.toThrow(ServiceNotFound);
  });

  it('rejects when service is inactive with 400', async () => {
    mockServiceRepo.findById.mockResolvedValue({
      _id: '507f1f77bcf86cd799439011',
      name: 'Servicio Inactivo',
      isActive: false
    });

    await expect(
      useCase.execute({
        userId: '507f1f77bcf86cd799439012',
        serviceId: '507f1f77bcf86cd799439011',
        date: '2027-01-01',
        time: '10:00'
      })
    ).rejects.toMatchObject({
      message: 'El servicio no está activo',
      statusCode: 400
    });
  });
});
