import { useCases } from '../../../shared/infrastructure/container.js';
import { ApiResponse } from '../../../shared/domain/ApiResponse.js';
import { AppointmentModel } from './AppointmentModel.js';
import { UserModel } from '../../auth/infrastructure/UserModel.js';
import {
  notifyNewAppointment,
  notifyCancelledAppointment,
  notifyAppointmentConfirmed,
  notifyAppointmentCompleted,
  notifyAppointmentCancelledByAdmin
} from '../../../shared/infrastructure/socket/SocketManager.js';
import FirebaseService from '../../../shared/infrastructure/firebase/FirebaseService.js';
import { sendError } from '../../../shared/infrastructure/http/sendError.js';

async function sendPushToOwner(appointment, notification) {
  try {
    const userId = appointment.userId?._id?.toString() || appointment.userId?.toString() || appointment.userId;
    if (!userId) return;

    const user = await UserModel.findById(userId).select('fcmTokens').lean();
    if (!user || !user.fcmTokens || user.fcmTokens.length === 0) return;

    await FirebaseService.sendMulticast(user.fcmTokens, notification);
  } catch (err) {
    console.warn('Push notification failed:', err.message);
  }
}

export class AppointmentController {
  constructor() {
    this.createAppointmentUseCase = useCases.appointments.create();
    this.getAvailableSlotsUseCase = useCases.appointments.getSlots();
    this.cancelAppointmentUseCase = useCases.appointments.cancel();
    this.getUserAppointmentsUseCase = useCases.appointments.getUserAppointments();
    this.getAppointmentStatsUseCase = useCases.appointments.getStats();
    this.getAllAppointmentsUseCase = useCases.appointments.getAll();
    this.updateAppointmentStatusUseCase = useCases.appointments.updateStatus();
    this.quoteAppointmentUseCase = useCases.appointments.quote();
    this.getBirthdayPerkUseCase = useCases.appointments.birthdayPerk();
    this.getBookingLimitUseCase = useCases.appointments.bookingLimit();
  }

  async create(req, res) {
    try {
      const { id: userId, role } = req.user;
      const { serviceId, date, time, applyBirthdayDiscount } = req.body;

      if (!serviceId || !date || !time) {
        return res.status(400).json({ success: false, message: 'serviceId, date and time are required' });
      }

      const appointment = await this.createAppointmentUseCase.execute({
        userId,
        role,
        serviceId,
        date,
        time,
        applyBirthdayDiscount
      });

      // Popular datos para la notificación del admin
      try {
        const populated = await AppointmentModel.findById(appointment._id)
          .populate('userId', 'name email phone')
          .populate('serviceId', 'name price durationMin')
          .lean();

        notifyNewAppointment(populated || appointment);

        // Push notification a todos los admins
        const admins = await UserModel.find({
          role: 'admin',
          fcmTokens: { $exists: true, $not: { $size: 0 } }
        })
          .select('fcmTokens')
          .lean();

        const adminTokens = admins.flatMap((a) => a.fcmTokens || []);
        if (adminTokens.length > 0) {
          const clientName = populated?.userId?.name || 'Un cliente';
          const serviceName = populated?.serviceId?.name || 'un servicio';
          FirebaseService.sendMulticast(adminTokens, {
            title: '📅 Nueva reserva',
            body: `${clientName} reservó ${serviceName} para el ${appointment.date} a las ${appointment.time}`,
            data: {
              type: 'new_appointment',
              appointmentId: appointment._id.toString(),
              date: appointment.date,
              time: appointment.time
            }
          }).catch((err) => console.warn('Push admin failed:', err.message));
        }
      } catch (err) {
        console.warn('Notify error:', err.message);
        notifyNewAppointment(appointment);
      }

      const { statusCode, body } = ApiResponse.created(appointment);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async quote(req, res) {
    try {
      const userId = req.user.id;
      const { serviceId } = req.query;

      if (!serviceId) {
        return res.status(400).json({ success: false, message: 'serviceId is required' });
      }

      const quote = await this.quoteAppointmentUseCase.execute({ userId, serviceId });
      const { statusCode, body } = ApiResponse.success(quote);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async birthdayPerk(req, res) {
    try {
      const userId = req.user.id;
      const perk = await this.getBirthdayPerkUseCase.execute({ userId, date: req.query.date });
      const { statusCode, body } = ApiResponse.success(perk);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async bookingLimit(req, res) {
    try {
      const { id: userId, role } = req.user;
      const result = await this.getBookingLimitUseCase.execute({ userId, role });
      const { statusCode, body } = ApiResponse.success(result, 200);
      return res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async getSlots(req, res) {
    try {
      const { date } = req.query;
      if (!date) {
        return res.status(400).json({ success: false, message: 'Date is required' });
      }

      const slots = await this.getAvailableSlotsUseCase.execute(date);
      const { statusCode, body } = ApiResponse.success(slots);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async cancel(req, res) {
    try {
      const { id } = req.params;
      const { reason } = req.body;
      const userId = req.user.id;

      const appointment = await this.cancelAppointmentUseCase.execute(id, userId, reason);

      notifyCancelledAppointment(appointment);

      const { statusCode, body } = ApiResponse.success(appointment);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async getUserAppointments(req, res) {
    try {
      const userId = req.user.id;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;

      const { appointments, total } = await this.getUserAppointmentsUseCase.execute(userId, { page, limit });

      const { statusCode, body } = ApiResponse.paginated(appointments, page, limit, total);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async getStats(req, res) {
    try {
      const stats = await this.getAppointmentStatsUseCase.execute();
      const { statusCode, body } = ApiResponse.success(stats);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async getAllAppointments(req, res) {
    try {
      const page = parseInt(req.query.page, 10) || 1;
      const parsedLimit = parseInt(req.query.limit, 10) || 20;
      const limit = Math.min(Math.max(parsedLimit, 1), 50);
      const status = req.query.status || null;
      const date = req.query.date || null;
      const q = req.query.q || null;
      const sort = req.query.sort || 'recent';

      const { appointments, total } = await this.getAllAppointmentsUseCase.execute({
        page,
        limit,
        status,
        date,
        q,
        sort
      });

      const { statusCode, body } = ApiResponse.paginated(appointments, page, limit, total);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async updateStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const adminUser = req.user;

      const updated = await this.updateAppointmentStatusUseCase.execute({
        appointmentId: id,
        newStatus: status,
        adminUser
      });

      // Poblar userId y serviceId para las notificaciones,
      // igual que hacía la versión anterior con Mongo directo
      const populated = await AppointmentModel.findById(updated._id)
        .populate('userId', 'name email phone')
        .populate('serviceId', 'name price durationMin')
        .lean();

      if (status === 'confirmed') {
        notifyAppointmentConfirmed(populated);
        await sendPushToOwner(populated, {
          title: '✅ Cita confirmada',
          body: `Tu cita del ${populated.date} a las ${populated.time} ha sido confirmada.`,
          data: { type: 'appointment_confirmed', appointmentId: populated._id.toString() }
        });
      } else if (status === 'completed') {
        notifyAppointmentCompleted(populated);
        await sendPushToOwner(populated, {
          title: '⭐ Cita completada',
          body: `¡Gracias por visitarnos! ¿Cómo fue tu experiencia?`,
          data: { type: 'appointment_completed', appointmentId: populated._id.toString() }
        });
      }

      const pts = updated.leaguePointsAwarded ?? populated?.leaguePointsAwarded ?? 0;
      let message = 'Cita actualizada';
      if (status === 'completed') {
        const loyaltyVisitAdded = Boolean(updated.loyaltyVisitAdded ?? populated?.loyaltyVisitAdded);
        message =
          'Cita completada' + (loyaltyVisitAdded ? ' · +1 visita' : '') + (pts > 0 ? ` · +${pts} pts Liga` : '');
        if (updated.leagueSeasonClosed) message += ' · Liga cerrada: no se sumaron puntos';
      }

      const responseData = populated || updated;
      if (responseData) {
        if (updated.leaguePointsAwarded !== undefined) {
          responseData.leaguePointsAwarded = updated.leaguePointsAwarded;
        }
        if (updated.loyaltyVisitAdded !== undefined) {
          responseData.loyaltyVisitAdded = updated.loyaltyVisitAdded;
        }
      }

      const { statusCode, body } = ApiResponse.success(responseData, 200, message);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async cancelAsAdmin(req, res) {
    try {
      const { id } = req.params;
      const { cancelReason, reason } = req.body ?? {};

      const appointment = await AppointmentModel.findById(id).lean();
      if (!appointment) {
        return res.status(404).json({
          success: false,
          message: 'Cita no encontrada'
        });
      }

      if (appointment.status === 'cancelled' || appointment.status === 'completed') {
        return res.status(400).json({
          success: false,
          message: 'No se puede cancelar esta cita'
        });
      }

      const updated = await AppointmentModel.findOneAndUpdate(
        { _id: id, status: appointment.status },
        {
          $set: {
            status: 'cancelled',
            cancelledAt: new Date(),
            cancelReason: cancelReason || reason || 'Cancelada por administrador'
          }
        },
        { new: true }
      )
        .populate('userId', 'name email phone')
        .populate('serviceId', 'name price durationMin')
        .lean();

      if (!updated) {
        return res.status(409).json({
          success: false,
          message: 'La cita ya fue actualizada'
        });
      }

      notifyAppointmentCancelledByAdmin(updated);
      await sendPushToOwner(updated, {
        title: '❌ Cita cancelada',
        body: `Tu cita del ${updated.date} a las ${updated.time} fue cancelada: ${updated.cancelReason}`,
        data: {
          type: 'appointment_cancelled_by_admin',
          appointmentId: updated._id.toString(),
          cancelReason: updated.cancelReason
        }
      });

      const { statusCode, body } = ApiResponse.success(updated, 200);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }
}
