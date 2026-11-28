import { jest } from '@jest/globals';
import {
  initSocketServer,
  getIO,
  notifyNewAppointment,
  notifyCancelledAppointment,
  notifyAppointmentConfirmed,
  notifyAppointmentCompleted,
  notifyAppointmentCancelledByAdmin,
  notifyRaffleUpdate,
  notifyRaffleWinner,
  notifyAppearanceUpdated
} from '../../src/shared/infrastructure/socket/SocketManager.js';
import JwtService from '../../src/shared/infrastructure/jwt/JwtService.js';

describe('SocketManager', () => {
  let mockHttpServer;
  let ioInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    mockHttpServer = {};
    ioInstance = initSocketServer(mockHttpServer);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should return initialized io instance', () => {
    expect(getIO()).toBe(ioInstance);
  });

  describe('io.use middleware', () => {
    it('should allow anonymous connection when no token is provided', () => {
      const socket = {
        handshake: { auth: {} },
        data: {}
      };
      const next = jest.fn();

      const middleware = ioInstance.sockets._fns[0];
      middleware(socket, next);

      expect(next).toHaveBeenCalledWith();
      expect(socket.data.user).toBeUndefined();
    });

    it('should authenticate and set socket.data.user when valid token is provided', () => {
      const socket = {
        handshake: { auth: { token: 'valid-token' } },
        data: {}
      };
      const next = jest.fn();

      jest.spyOn(JwtService, 'verifyAccessToken').mockReturnValue({
        id: 'user-123',
        role: 'client'
      });

      const middleware = ioInstance.sockets._fns[0];
      middleware(socket, next);

      expect(next).toHaveBeenCalledWith();
      expect(socket.data.user).toEqual({ id: 'user-123', role: 'client' });
    });

    it('should reject connection with error unauthorized when token is invalid', () => {
      const socket = {
        handshake: { auth: { token: 'bad-token' } },
        data: {}
      };
      const next = jest.fn();

      jest.spyOn(JwtService, 'verifyAccessToken').mockImplementation(() => {
        throw new Error('invalid token');
      });

      const middleware = ioInstance.sockets._fns[0];
      middleware(socket, next);

      expect(next).toHaveBeenCalledWith(expect.any(Error));
      expect(next.mock.calls[0][0].message).toBe('unauthorized');
    });
  });

  describe('connection event handling', () => {
    it('should join global room and not have join-user event', () => {
      const socket = {
        data: {},
        join: jest.fn(),
        on: jest.fn(),
        leave: jest.fn()
      };

      const connHandler = ioInstance.sockets.listeners('connection').slice(-1)[0];
      connHandler(socket);

      expect(socket.join).toHaveBeenCalledWith('global');
      // Must NOT register join-user
      const registeredEvents = socket.on.mock.calls.map((call) => call[0]);
      expect(registeredEvents).not.toContain('join-user');
    });

    it('should join user and admins rooms for authenticated admin', () => {
      const socket = {
        data: { user: { id: 'admin-1', role: 'admin' } },
        join: jest.fn(),
        on: jest.fn(),
        leave: jest.fn()
      };

      const connHandler = ioInstance.sockets.listeners('connection').slice(-1)[0];
      connHandler(socket);

      expect(socket.join).toHaveBeenCalledWith('global');
      expect(socket.join).toHaveBeenCalledWith('user:admin-1');
      expect(socket.join).toHaveBeenCalledWith('admins');
    });

    it('should join only user room for client', () => {
      const socket = {
        data: { user: { id: 'client-1', role: 'client' } },
        join: jest.fn(),
        on: jest.fn(),
        leave: jest.fn()
      };

      const connHandler = ioInstance.sockets.listeners('connection').slice(-1)[0];
      connHandler(socket);

      expect(socket.join).toHaveBeenCalledWith('global');
      expect(socket.join).toHaveBeenCalledWith('user:client-1');
      expect(socket.join).not.toHaveBeenCalledWith('admins');
    });
  });

  describe('appointment notifications', () => {
    let mockTo;
    let emitAdmins;
    let emitUser;
    let emitGlobal;

    beforeEach(() => {
      emitAdmins = jest.fn();
      emitUser = jest.fn();
      emitGlobal = jest.fn();

      mockTo = jest.spyOn(ioInstance, 'to').mockImplementation((room) => {
        if (room === 'admins') return { emit: emitAdmins };
        if (room === 'user:client-456') return { emit: emitUser };
        if (room === 'global') return { emit: emitGlobal };
        return { emit: jest.fn() };
      });
    });

    const appointment = {
      _id: 'app-1',
      date: '2026-11-05',
      time: '14:00',
      status: 'pending',
      serviceId: { name: 'Corte Clásico' },
      userId: { _id: 'client-456', name: 'Julian Dominguez', email: 'julian@secret.com', phone: '123456789' }
    };

    it('notifyNewAppointment: emits minimal data to admins and user, NEVER to global, and excludes email/phone', () => {
      notifyNewAppointment(appointment);

      expect(mockTo).toHaveBeenCalledWith('admins');
      expect(emitAdmins).toHaveBeenCalledWith('appointment:created', {
        _id: 'app-1',
        date: '2026-11-05',
        time: '14:00',
        status: 'pending',
        serviceName: 'Corte Clásico',
        clientName: 'Julian Dominguez'
      });
      // Verify no email/phone in admin payload
      expect(emitAdmins.mock.calls[0][1]).not.toHaveProperty('email');
      expect(emitAdmins.mock.calls[0][1]).not.toHaveProperty('phone');

      expect(mockTo).toHaveBeenCalledWith('user:client-456');
      expect(emitUser).toHaveBeenCalledWith('appointment:created', {
        _id: 'app-1',
        date: '2026-11-05',
        time: '14:00',
        status: 'pending',
        serviceName: 'Corte Clásico'
      });
      expect(emitUser.mock.calls[0][1]).not.toHaveProperty('clientName');

      expect(emitGlobal).not.toHaveBeenCalled();
    });

    it('notifyCancelledAppointment: emits to admins and user, never to global', () => {
      notifyCancelledAppointment({ ...appointment, status: 'cancelled' });

      expect(emitAdmins).toHaveBeenCalledWith(
        'appointment:cancelled',
        expect.objectContaining({
          _id: 'app-1',
          status: 'cancelled'
        })
      );
      expect(emitUser).toHaveBeenCalledWith(
        'appointment:cancelled',
        expect.objectContaining({
          _id: 'app-1',
          status: 'cancelled'
        })
      );
      expect(emitGlobal).not.toHaveBeenCalled();
    });

    it('notifyAppointmentConfirmed: emits to admins and user, never to global', () => {
      notifyAppointmentConfirmed(appointment);

      expect(emitAdmins).toHaveBeenCalledWith(
        'appointment:confirmed',
        expect.objectContaining({
          status: 'confirmed'
        })
      );
      expect(emitUser).toHaveBeenCalledWith(
        'appointment:confirmed',
        expect.objectContaining({
          status: 'confirmed'
        })
      );
      expect(emitGlobal).not.toHaveBeenCalled();
    });

    it('notifyAppointmentCompleted: emits to admins and user, never to global', () => {
      notifyAppointmentCompleted(appointment);

      expect(emitAdmins).toHaveBeenCalledWith(
        'appointment:completed',
        expect.objectContaining({
          status: 'completed'
        })
      );
      expect(emitUser).toHaveBeenCalledWith(
        'appointment:completed',
        expect.objectContaining({
          status: 'completed'
        })
      );
      expect(emitGlobal).not.toHaveBeenCalled();
    });

    it('notifyAppointmentCancelledByAdmin: emits to admins and user, never to global', () => {
      notifyAppointmentCancelledByAdmin({ ...appointment, cancelReason: 'Barbería cerrada' });

      expect(emitAdmins).toHaveBeenCalledWith(
        'appointment:cancelled-by-admin',
        expect.objectContaining({
          status: 'cancelled'
        })
      );
      expect(emitUser).toHaveBeenCalledWith(
        'appointment:cancelled-by-admin',
        expect.objectContaining({
          status: 'cancelled',
          cancelReason: 'Barbería cerrada'
        })
      );
      expect(emitGlobal).not.toHaveBeenCalled();
    });

    it('notifyRaffleUpdate and notifyAppearanceUpdated emit to global', () => {
      notifyRaffleUpdate({ _id: 'raf-1' });
      expect(mockTo).toHaveBeenCalledWith('global');
      expect(emitGlobal).toHaveBeenCalledWith('raffle:updated', { raffleId: 'raf-1' });

      notifyAppearanceUpdated({ key: 'theme' });
      expect(emitGlobal).toHaveBeenCalledWith('appearance:updated', { key: 'theme' });
    });

    it.each([
      ['BS012', 'Ana T. · BS012'],
      [null, 'Ana T.']
    ])('publica el nombre enmascarado del ganador y el código %s', (memberCode, winnerDisplayName) => {
      notifyRaffleWinner({
        _id: 'raf-1',
        prize: { name: 'Corte' },
        winner: { name: 'Ana Torres', memberCode, userId: 'client-456' }
      });

      expect(emitGlobal).toHaveBeenCalledWith('raffle:winner', {
        raffleId: 'raf-1',
        prizeName: 'Corte',
        winnerDisplayName,
        memberCode
      });
      expect(emitUser).toHaveBeenCalledWith('raffle:you-won', { raffleId: 'raf-1', prizeName: 'Corte' });
    });
  });
});
