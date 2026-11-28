import { jest } from '@jest/globals';
import { CancelAppointmentUseCase } from '../../src/domains/appointments/application/CancelAppointmentUseCase.js';
import { CancelTooLate, AppointmentNotFound } from '../../src/domains/appointments/domain/AppointmentErrors.js';
import { ConflictError } from '../../src/shared/domain/DomainError.js';

describe('CancelAppointmentUseCase', () => {
  let useCase;
  let mockAppointmentRepo;

  beforeEach(() => {
    mockAppointmentRepo = {
      findById: jest.fn(),
      updateStatusIfCurrent: jest.fn()
    };
    useCase = new CancelAppointmentUseCase(mockAppointmentRepo);
  });

  it('rejects cancellation if user is not the appointment owner', async () => {
    mockAppointmentRepo.findById.mockResolvedValue({
      _id: 'app1',
      userId: 'user1',
      status: 'pending',
      date: '2027-01-01',
      time: '10:00'
    });

    await expect(useCase.execute('app1', 'different-user', 'Reason')).rejects.toThrow(AppointmentNotFound);
  });

  it('rechaza la cancelación de una cita pasada con el código CANCEL_TOO_LATE', async () => {
    mockAppointmentRepo.findById.mockResolvedValue({
      _id: 'app1',
      userId: 'user1',
      status: 'confirmed',
      date: '2020-01-01',
      time: '10:00'
    });

    await expect(useCase.execute('app1', 'user1', 'Motivo')).rejects.toThrow(CancelTooLate);
  });

  it('permite cancelar una confirmada a tres horas y rechaza otra a una hora en APP_TIMEZONE', async () => {
    jest.useFakeTimers({ now: new Date('2026-11-27T15:00:00Z') });
    try {
      const appointment = { _id: 'app1', userId: 'user1', status: 'confirmed', date: '2026-11-27' };
      mockAppointmentRepo.findById
        .mockResolvedValueOnce({ ...appointment, time: '13:00' })
        .mockResolvedValueOnce({ ...appointment, time: '12:00' })
        .mockResolvedValueOnce({ ...appointment, time: '11:00' });
      mockAppointmentRepo.updateStatusIfCurrent.mockResolvedValue({ ...appointment, status: 'cancelled' });

      await expect(useCase.execute('app1', 'user1')).resolves.toMatchObject({ status: 'cancelled' });
      await expect(useCase.execute('app1', 'user1')).resolves.toMatchObject({ status: 'cancelled' });
      await expect(useCase.execute('app1', 'user1')).rejects.toMatchObject({
        statusCode: 409,
        code: 'CANCEL_TOO_LATE',
        message: 'Faltan menos de 2 horas. Escríbenos por WhatsApp para cancelar.'
      });
      expect(mockAppointmentRepo.updateStatusIfCurrent).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });

  it('permite cancelar cita futura y actualiza atómicamente', async () => {
    mockAppointmentRepo.findById.mockResolvedValue({
      _id: 'app1',
      userId: 'user1',
      status: 'confirmed',
      date: '2030-12-31',
      time: '15:00'
    });

    mockAppointmentRepo.updateStatusIfCurrent.mockResolvedValue({
      _id: 'app1',
      userId: 'user1',
      status: 'cancelled',
      date: '2030-12-31',
      time: '15:00'
    });

    const result = await useCase.execute('app1', 'user1', 'Ya no puedo ir');
    expect(result.status).toBe('cancelled');
    expect(mockAppointmentRepo.updateStatusIfCurrent).toHaveBeenCalledWith(
      'app1',
      'confirmed',
      'cancelled',
      expect.objectContaining({
        cancelReason: 'Ya no puedo ir'
      })
    );
  });

  it('falla con ConflictError 409 si la cita ya fue actualizada por otra petición', async () => {
    mockAppointmentRepo.findById.mockResolvedValue({
      _id: 'app1',
      userId: 'user1',
      status: 'confirmed',
      date: '2030-12-31',
      time: '15:00'
    });

    mockAppointmentRepo.updateStatusIfCurrent.mockResolvedValue(null);

    await expect(useCase.execute('app1', 'user1', 'Cancel')).rejects.toThrow(ConflictError);
  });
});
