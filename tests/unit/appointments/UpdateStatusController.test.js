import { jest } from '@jest/globals';
import { AppointmentController } from '../../../src/domains/appointments/infrastructure/AppointmentController.js';
import { AppointmentModel } from '../../../src/domains/appointments/infrastructure/AppointmentModel.js';
import { UserModel } from '../../../src/domains/auth/infrastructure/UserModel.js';

describe('AppointmentController - updateStatus', () => {
  let controller;
  let mockUseCase;
  let mockReq;
  let mockRes;

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new AppointmentController();
    mockUseCase = {
      execute: jest.fn()
    };
    controller.updateAppointmentStatusUseCase = mockUseCase;

    mockReq = {
      params: { id: '64f1a2b3c4d5e6f7a8b9c0d1' },
      body: { status: 'confirmed' },
      user: { id: 'admin1', role: 'admin' }
    };

    mockRes = {
      statusCode: null,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(data) {
        this.body = data;
        return this;
      }
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('confirmar devuelve status 200 y success true', async () => {
    const updatedMock = {
      _id: '64f1a2b3c4d5e6f7a8b9c0d1',
      status: 'confirmed',
      date: '2026-11-20',
      time: '10:00'
    };
    mockUseCase.execute.mockResolvedValue(updatedMock);

    const populatedMock = {
      _id: '64f1a2b3c4d5e6f7a8b9c0d1',
      status: 'confirmed',
      date: '2026-11-20',
      time: '10:00',
      userId: { _id: 'user1', name: 'Juan Perez' },
      serviceId: { name: 'Corte Clásico', price: 25000, durationMin: 30 }
    };

    const queryMock = {
      populate: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue(populatedMock)
    };
    jest.spyOn(AppointmentModel, 'findById').mockReturnValue(queryMock);
    jest.spyOn(UserModel, 'findById').mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue(null)
      })
    });

    await controller.updateStatus(mockReq, mockRes);

    expect(mockRes.statusCode).toBe(200);
    expect(mockRes.body.success).toBe(true);
    expect(mockRes.body.message).toBe('Cita actualizada');
    expect(mockRes.body.data._id).toBe('64f1a2b3c4d5e6f7a8b9c0d1');
  });

  it('completar devuelve 200 con mensaje de puntos de la Liga cuando otorga puntos', async () => {
    mockReq.body.status = 'completed';
    const updatedMock = {
      _id: '64f1a2b3c4d5e6f7a8b9c0d1',
      status: 'completed',
      date: '2026-11-20',
      time: '10:00',
      leaguePointsAwarded: 50
    };
    mockUseCase.execute.mockResolvedValue(updatedMock);

    const populatedMock = {
      _id: '64f1a2b3c4d5e6f7a8b9c0d1',
      status: 'completed',
      date: '2026-11-20',
      time: '10:00',
      userId: { _id: 'user1', name: 'Juan Perez' },
      serviceId: { name: 'Corte + Barba', price: 35000, durationMin: 45 }
    };

    const queryMock = {
      populate: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue(populatedMock)
    };
    jest.spyOn(AppointmentModel, 'findById').mockReturnValue(queryMock);
    jest.spyOn(UserModel, 'findById').mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue(null)
      })
    });

    await controller.updateStatus(mockReq, mockRes);

    expect(mockRes.statusCode).toBe(200);
    expect(mockRes.body.success).toBe(true);
    expect(mockRes.body.message).toBe('Cita completada · +50 pts Liga');
  });

  it('completar devuelve 200 con mensaje de visita y puntos cuando ambos aplican', async () => {
    mockReq.body.status = 'completed';
    const updatedMock = {
      _id: '64f1a2b3c4d5e6f7a8b9c0d1',
      status: 'completed',
      date: '2026-11-20',
      time: '10:00',
      loyaltyVisitAdded: true,
      leaguePointsAwarded: 15
    };
    mockUseCase.execute.mockResolvedValue(updatedMock);

    const populatedMock = {
      _id: '64f1a2b3c4d5e6f7a8b9c0d1',
      status: 'completed',
      date: '2026-11-20',
      time: '10:00',
      userId: { _id: 'user1', name: 'Juan Perez' },
      serviceId: { name: 'Corte + Barba', price: 35000, durationMin: 45 }
    };

    const queryMock = {
      populate: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue(populatedMock)
    };
    jest.spyOn(AppointmentModel, 'findById').mockReturnValue(queryMock);
    jest.spyOn(UserModel, 'findById').mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue(null)
      })
    });

    await controller.updateStatus(mockReq, mockRes);

    expect(mockRes.statusCode).toBe(200);
    expect(mockRes.body.success).toBe(true);
    expect(mockRes.body.message).toBe('Cita completada · +1 visita · +15 pts Liga');
  });

  it('completar devuelve 200 con mensaje de visita cuando no hay puntos de Liga', async () => {
    mockReq.body.status = 'completed';
    const updatedMock = {
      _id: '64f1a2b3c4d5e6f7a8b9c0d1',
      status: 'completed',
      date: '2026-11-20',
      time: '10:00',
      loyaltyVisitAdded: true,
      leaguePointsAwarded: 0
    };
    mockUseCase.execute.mockResolvedValue(updatedMock);

    const populatedMock = {
      _id: '64f1a2b3c4d5e6f7a8b9c0d1',
      status: 'completed',
      date: '2026-11-20',
      time: '10:00',
      userId: { _id: 'user1', name: 'Juan Perez' },
      serviceId: { name: 'Corte Básico', price: 20000, durationMin: 30 }
    };

    const queryMock = {
      populate: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue(populatedMock)
    };
    jest.spyOn(AppointmentModel, 'findById').mockReturnValue(queryMock);
    jest.spyOn(UserModel, 'findById').mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue(null)
      })
    });

    await controller.updateStatus(mockReq, mockRes);

    expect(mockRes.statusCode).toBe(200);
    expect(mockRes.body.success).toBe(true);
    expect(mockRes.body.message).toBe('Cita completada · +1 visita');
  });

  it('informa la Liga cerrada al completar la cita', async () => {
    mockReq.body.status = 'completed';
    const updated = {
      _id: mockReq.params.id,
      date: '2026-11-20',
      time: '10:00',
      leaguePointsAwarded: 0,
      leagueSeasonClosed: true
    };
    mockUseCase.execute.mockResolvedValue(updated);
    jest.spyOn(AppointmentModel, 'findById').mockReturnValue({
      populate: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue({
        _id: updated._id,
        date: updated.date,
        time: updated.time
      })
    });

    await controller.updateStatus(mockReq, mockRes);

    expect(mockRes.statusCode).toBe(200);
    expect(mockRes.body.message).toBe('Cita completada · Liga cerrada: no se sumaron puntos');
  });
});
