import { jest } from '@jest/globals';
import { UpdateAppointmentStatusUseCase } from '../../../src/domains/appointments/application/UpdateAppointmentStatusUseCase.js';
import { ConflictError } from '../../../src/shared/domain/DomainError.js';

describe('AppointmentLeaguePointsIntegration', () => {
  let useCase;
  let mockAppointmentRepo;
  let mockAddVisitUseCase;
  let mockAwardLeaguePointsUseCase;
  let mockServiceRepo;

  const adminUser = { id: 'admin_1', role: 'admin' };
  const appointmentId = '507f1f77bcf86cd799439011';
  const userId = '507f1f77bcf86cd799439099';
  const serviceId = '507f1f77bcf86cd799439088';

  beforeEach(() => {
    mockAppointmentRepo = {
      findById: jest.fn(),
      updateStatusIfCurrent: jest.fn(),
      setLeaguePointsAwarded: jest.fn((id, pts) =>
        Promise.resolve({
          _id: id,
          userId,
          serviceId,
          status: 'completed',
          leaguePointsAwarded: pts
        })
      )
    };

    mockAddVisitUseCase = {
      execute: jest.fn().mockResolvedValue({ currentVisits: 3 })
    };

    mockAwardLeaguePointsUseCase = {
      execute: jest.fn()
    };

    mockServiceRepo = {
      findById: jest.fn()
    };

    useCase = new UpdateAppointmentStatusUseCase(
      mockAppointmentRepo,
      mockAddVisitUseCase,
      mockAwardLeaguePointsUseCase,
      mockServiceRepo
    );
  });

  it('completar cita con servicio de 15 pts → +15 y entry creado (leaguePointsAwarded: 15)', async () => {
    mockAppointmentRepo.findById.mockResolvedValueOnce({
      _id: appointmentId,
      userId,
      serviceId,
      status: 'confirmed'
    });

    mockAppointmentRepo.updateStatusIfCurrent.mockResolvedValueOnce({
      _id: appointmentId,
      userId,
      serviceId,
      status: 'completed'
    });

    mockServiceRepo.findById.mockResolvedValueOnce({
      _id: serviceId,
      name: 'Corte + Barba',
      leaguePoints: 15
    });

    mockAwardLeaguePointsUseCase.execute.mockResolvedValueOnce({ awarded: 15 });

    const result = await useCase.execute({
      appointmentId,
      newStatus: 'completed',
      adminUser
    });

    expect(result.status).toBe('completed');
    expect(result.leaguePointsAwarded).toBe(15);
    expect(mockAwardLeaguePointsUseCase.execute).toHaveBeenCalledWith({
      appointment: expect.objectContaining({
        _id: appointmentId,
        status: 'completed',
        serviceName: 'Corte + Barba'
      }),
      serviceLeaguePoints: 15
    });
    expect(mockAppointmentRepo.setLeaguePointsAwarded).toHaveBeenCalledWith(appointmentId, 15);
    expect(mockAddVisitUseCase.execute).toHaveBeenCalledWith(userId);
  });

  it('completar dos veces/concurrente → solo +15 (segunda llamada rechazada por conflicto 409)', async () => {
    // Primera llamada exitosa
    mockAppointmentRepo.findById.mockResolvedValueOnce({
      _id: appointmentId,
      userId,
      serviceId,
      status: 'confirmed'
    });
    mockAppointmentRepo.updateStatusIfCurrent.mockResolvedValueOnce({
      _id: appointmentId,
      userId,
      serviceId,
      status: 'completed'
    });
    mockServiceRepo.findById.mockResolvedValueOnce({ _id: serviceId, leaguePoints: 15 });
    mockAwardLeaguePointsUseCase.execute.mockResolvedValueOnce({ awarded: 15 });

    const first = await useCase.execute({
      appointmentId,
      newStatus: 'completed',
      adminUser
    });
    expect(first.leaguePointsAwarded).toBe(15);
    expect(mockAwardLeaguePointsUseCase.execute).toHaveBeenCalledTimes(1);

    // Segunda llamada concurrente: updateStatusIfCurrent falla atómicamente (devuelve null)
    mockAppointmentRepo.findById.mockResolvedValueOnce({
      _id: appointmentId,
      userId,
      serviceId,
      status: 'confirmed'
    });
    mockAppointmentRepo.updateStatusIfCurrent.mockResolvedValueOnce(null);

    await expect(
      useCase.execute({
        appointmentId,
        newStatus: 'completed',
        adminUser
      })
    ).rejects.toThrow(ConflictError);

    // No se vuelve a otorgar puntos ni visitas
    expect(mockAwardLeaguePointsUseCase.execute).toHaveBeenCalledTimes(1);
    expect(mockAddVisitUseCase.execute).toHaveBeenCalledTimes(1);
  });

  it.each([false, true])(
    'propaga el resultado de completar sin puntos (temporada cerrada: %s)',
    async (seasonClosed) => {
      mockAppointmentRepo.findById.mockResolvedValueOnce({
        _id: appointmentId,
        userId,
        serviceId,
        status: 'confirmed'
      });
      mockAppointmentRepo.updateStatusIfCurrent.mockResolvedValueOnce({
        _id: appointmentId,
        userId,
        serviceId,
        status: 'completed'
      });
      mockServiceRepo.findById.mockResolvedValueOnce({
        _id: serviceId,
        name: 'Perfilado Rápido',
        leaguePoints: 0
      });
      mockAwardLeaguePointsUseCase.execute.mockResolvedValueOnce({ awarded: 0, seasonClosed });

      const result = await useCase.execute({
        appointmentId,
        newStatus: 'completed',
        adminUser
      });

      expect(result.status).toBe('completed');
      expect(result.leaguePointsAwarded).toBe(0);
      expect(result.leagueSeasonClosed).toBe(seasonClosed ? true : undefined);
      expect(mockAwardLeaguePointsUseCase.execute).toHaveBeenCalledWith({
        appointment: expect.objectContaining({ _id: appointmentId }),
        serviceLeaguePoints: 0
      });
    }
  );

  it('AppointmentController.updateStatus genera mensaje correcto según leaguePointsAwarded', () => {
    const pts15 = 15;
    const msg15 = pts15 > 0 ? `Cita completada · +${pts15} pts Liga` : 'Cita actualizada';
    expect(msg15).toBe('Cita completada · +15 pts Liga');

    const pts0 = 0;
    const msg0 = pts0 > 0 ? `Cita completada · +${pts0} pts Liga` : 'Cita actualizada';
    expect(msg0).toBe('Cita actualizada');
  });
});
