import { jest } from '@jest/globals';
import { UpdateAppointmentStatusUseCase } from '../../src/domains/appointments/application/UpdateAppointmentStatusUseCase.js';
import { ConflictError, ForbiddenError } from '../../src/shared/domain/DomainError.js';
import { AppointmentAlreadyFinished } from '../../src/domains/appointments/domain/AppointmentErrors.js';

describe('UpdateAppointmentStatusUseCase', () => {
  let useCase;
  let mockAppointmentRepo;
  let mockAddVisitUseCase;

  beforeEach(() => {
    mockAppointmentRepo = {
      findById: jest.fn(),
      updateStatusIfCurrent: jest.fn()
    };

    mockAddVisitUseCase = {
      execute: jest.fn().mockResolvedValue({ currentVisits: 5 })
    };

    useCase = new UpdateAppointmentStatusUseCase(mockAppointmentRepo, mockAddVisitUseCase);
  });

  it('rejects if non-admin tries to change status', async () => {
    await expect(
      useCase.execute({
        appointmentId: '507f1f77bcf86cd799439011',
        newStatus: 'confirmed',
        adminUser: { id: 'u1', role: 'client' }
      })
    ).rejects.toThrow(ForbiddenError);
  });

  it('doble completado → 1 sola visita (atomic update prevents double visits)', async () => {
    const adminUser = { id: 'admin1', role: 'admin' };
    const appointmentId = '507f1f77bcf86cd799439011';
    const userId = '507f1f77bcf86cd799439099';

    // First call: appointment is confirmed, updateStatusIfCurrent succeeds
    mockAppointmentRepo.findById.mockResolvedValueOnce({
      _id: appointmentId,
      userId,
      status: 'confirmed'
    });
    mockAppointmentRepo.updateStatusIfCurrent.mockResolvedValueOnce({
      _id: appointmentId,
      userId,
      status: 'completed'
    });

    const firstResult = await useCase.execute({
      appointmentId,
      newStatus: 'completed',
      adminUser
    });

    expect(firstResult.status).toBe('completed');
    expect(mockAddVisitUseCase.execute).toHaveBeenCalledTimes(1);
    expect(mockAddVisitUseCase.execute).toHaveBeenCalledWith(userId);

    // Second concurrent call:
    // Either updateStatusIfCurrent returns null (race condition caught atomically)
    mockAppointmentRepo.findById.mockResolvedValueOnce({
      _id: appointmentId,
      userId,
      status: 'confirmed' // simulate race read before commit
    });
    mockAppointmentRepo.updateStatusIfCurrent.mockResolvedValueOnce(null);

    await expect(
      useCase.execute({
        appointmentId,
        newStatus: 'completed',
        adminUser
      })
    ).rejects.toThrow(ConflictError);

    // addVisit was NOT called again
    expect(mockAddVisitUseCase.execute).toHaveBeenCalledTimes(1);

    // If appointment is already read as completed
    mockAppointmentRepo.findById.mockResolvedValueOnce({
      _id: appointmentId,
      userId,
      status: 'completed'
    });

    await expect(
      useCase.execute({
        appointmentId,
        newStatus: 'completed',
        adminUser
      })
    ).rejects.toThrow(AppointmentAlreadyFinished);

    // addVisit still only called 1 time in total
    expect(mockAddVisitUseCase.execute).toHaveBeenCalledTimes(1);
  });

  it('guarda loyaltyVisitAdded: true cuando addVisit se ejecuta exitosamente', async () => {
    const adminUser = { id: 'admin1', role: 'admin' };
    const appointmentId = '507f1f77bcf86cd799439011';
    const userId = '507f1f77bcf86cd799439099';

    mockAppointmentRepo.setLoyaltyVisitAdded = jest.fn().mockImplementation((id, val) =>
      Promise.resolve({
        _id: id,
        userId,
        status: 'completed',
        loyaltyVisitAdded: val
      })
    );

    mockAppointmentRepo.findById.mockResolvedValueOnce({
      _id: appointmentId,
      userId,
      status: 'confirmed',
      loyaltyVisitAdded: false
    });
    mockAppointmentRepo.updateStatusIfCurrent.mockResolvedValueOnce({
      _id: appointmentId,
      userId,
      status: 'completed',
      loyaltyVisitAdded: false
    });

    const result = await useCase.execute({
      appointmentId,
      newStatus: 'completed',
      adminUser
    });

    expect(result.loyaltyVisitAdded).toBe(true);
    expect(mockAddVisitUseCase.execute).toHaveBeenCalledWith(userId);
    expect(mockAppointmentRepo.setLoyaltyVisitAdded).toHaveBeenCalledWith(appointmentId, true);
  });

  it('no vuelve a sumar visita si la cita ya tenía loyaltyVisitAdded true', async () => {
    const adminUser = { id: 'admin1', role: 'admin' };
    const appointmentId = '507f1f77bcf86cd799439011';
    const userId = '507f1f77bcf86cd799439099';

    mockAppointmentRepo.setLoyaltyVisitAdded = jest.fn();

    mockAppointmentRepo.findById.mockResolvedValueOnce({
      _id: appointmentId,
      userId,
      status: 'confirmed',
      loyaltyVisitAdded: true
    });
    mockAppointmentRepo.updateStatusIfCurrent.mockResolvedValueOnce({
      _id: appointmentId,
      userId,
      status: 'completed',
      loyaltyVisitAdded: true
    });

    const result = await useCase.execute({
      appointmentId,
      newStatus: 'completed',
      adminUser
    });

    expect(result.loyaltyVisitAdded).toBe(true);
    expect(mockAddVisitUseCase.execute).not.toHaveBeenCalled();
    expect(mockAppointmentRepo.setLoyaltyVisitAdded).not.toHaveBeenCalled();
  });

  it('si addVisit falla, no bloquea el completado y devuelve loyaltyVisitAdded: false', async () => {
    const adminUser = { id: 'admin1', role: 'admin' };
    const appointmentId = '507f1f77bcf86cd799439011';
    const userId = '507f1f77bcf86cd799439099';

    mockAddVisitUseCase.execute.mockRejectedValueOnce(new Error('DB failure'));
    mockAppointmentRepo.setLoyaltyVisitAdded = jest.fn();

    mockAppointmentRepo.findById.mockResolvedValueOnce({
      _id: appointmentId,
      userId,
      status: 'confirmed',
      loyaltyVisitAdded: false
    });
    mockAppointmentRepo.updateStatusIfCurrent.mockResolvedValueOnce({
      _id: appointmentId,
      userId,
      status: 'completed',
      loyaltyVisitAdded: false
    });

    const result = await useCase.execute({
      appointmentId,
      newStatus: 'completed',
      adminUser
    });

    expect(result.status).toBe('completed');
    expect(result.loyaltyVisitAdded).toBe(false);
    expect(mockAppointmentRepo.setLoyaltyVisitAdded).toHaveBeenCalledWith(appointmentId, false);
  });
});
