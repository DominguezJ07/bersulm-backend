import { jest } from '@jest/globals';
import { CreateAppointmentUseCase } from '../../src/domains/appointments/application/CreateAppointmentUseCase.js';
import { GetBookingLimitUseCase } from '../../src/domains/appointments/application/GetBookingLimitUseCase.js';
import { AppointmentModel } from '../../src/domains/appointments/infrastructure/AppointmentModel.js';
import { MongoAppointmentRepository } from '../../src/domains/appointments/infrastructure/MongoAppointmentRepository.js';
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
      countActiveByUser: jest.fn().mockResolvedValue(0),
      findByDate: jest.fn().mockResolvedValue([]),
      findBlockedSlots: jest.fn().mockResolvedValue([]),
      save: jest.fn().mockImplementation((data) => Promise.resolve({ _id: 'app123', ...data }))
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

  describe('límite de reservas activas', () => {
    const booking = {
      userId: '507f1f77bcf86cd799439012',
      serviceId: '507f1f77bcf86cd799439011',
      date: '2026-11-28',
      time: '10:00'
    };

    beforeEach(() => jest.useFakeTimers({ now: new Date('2026-11-27T15:00:00Z') }));
    afterEach(() => {
      jest.useRealTimers();
      jest.restoreAllMocks();
    });

    it('acepta dos pedidos concurrentes y rechaza el tercero con el código del límite', async () => {
      mockAppointmentRepo.countActiveByUser.mockImplementation(async () => mockAppointmentRepo.save.mock.calls.length);

      const results = await Promise.allSettled(
        ['10:00', '10:30', '11:00'].map((time) => useCase.execute({ ...booking, time }))
      );

      expect(results.map(({ status }) => status)).toEqual(['fulfilled', 'fulfilled', 'rejected']);
      expect(results[2].reason).toMatchObject({ statusCode: 409, code: 'ACTIVE_APPOINTMENTS_LIMIT' });
      expect(mockAppointmentRepo.save).toHaveBeenCalledTimes(2);
      await expect(new GetBookingLimitUseCase(mockAppointmentRepo).execute(booking)).resolves.toEqual({
        active: 2,
        max: 2,
        canBook: false
      });
    });

    it('permite reservar al admin sin aplicar el límite', async () => {
      mockAppointmentRepo.countActiveByUser.mockResolvedValue(2);
      await expect(useCase.execute({ ...booking, role: 'admin' })).resolves.toMatchObject({ status: 'pending' });
      expect(mockAppointmentRepo.countActiveByUser).not.toHaveBeenCalled();
    });

    it('excluye citas canceladas, completadas y pasadas del conteo', async () => {
      const countDocuments = jest.spyOn(AppointmentModel, 'countDocuments').mockResolvedValue(0);
      const repository = new MongoAppointmentRepository();

      await repository.countActiveByUser(booking.userId, { date: '2026-11-27', time: '10:00' });

      expect(countDocuments).toHaveBeenCalledWith({
        userId: booking.userId,
        status: { $in: ['pending', 'confirmed'] },
        $or: [{ date: { $gt: '2026-11-27' } }, { date: '2026-11-27', time: { $gte: '10:00' } }]
      });
    });
  });

  it('guarda dos franjas para un servicio de una hora y rechaza una reserva que se solapa', async () => {
    jest.useFakeTimers({ now: new Date('2026-11-27T15:00:00Z') });
    try {
      const booking = { userId: 'user1', serviceId: 'service1', date: '2026-11-28', time: '13:00' };
      mockServiceRepo.findById.mockResolvedValue({ isActive: true, durationMin: 60 });
      const first = await useCase.execute(booking);

      expect(mockAppointmentRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ durationMin: 60, occupiedSlots: ['13:00', '13:30'] })
      );
      mockAppointmentRepo.findByDate.mockResolvedValue([first]);

      await expect(useCase.execute({ ...booking, userId: 'user2', time: '13:30' })).rejects.toMatchObject({
        statusCode: 409
      });
      expect(mockAppointmentRepo.save).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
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
