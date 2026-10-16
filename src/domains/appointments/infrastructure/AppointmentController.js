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
    this.updateAppointmentStatusUseCase = useCases.appointments.updateStatus();
    this.quoteAppointmentUseCase = useCases.appointments.quote();
    this.getBirthdayPerkUseCase = useCases.appointments.birthdayPerk();
  }

  async create(req, res) {
    try {
      const userId = req.user.id;
      const { serviceId, date, time } = req.body;

      if (!serviceId || !date || !time) {
        return res.status(400).json({ success: false, message: 'serviceId, date and time are required' });
      }

      const appointment = await this.createAppointmentUseCase.execute({ userId, serviceId, date, time });

      // Popular datos para la notificación del admin
      try {
        const populated = await AppointmentModel.findById(appointment._id)
          .populate('userId', 'name email phone')
          .populate('serviceId', 'name price durationMin')
          .lean();

        notifyNewAppointment(populated || appointment);

        // Push notification a todos los admins
        const { UserModel } = await import('../../auth/infrastructure/UserModel.js');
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
      const { statusCode, body } = ApiResponse.error(error.message, error.statusCode || 500);
      res.status(statusCode).json(body);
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
      const { statusCode, body } = ApiResponse.error(error.message, error.statusCode || 500);
      res.status(statusCode).json(body);
    }
  }

  async birthdayPerk(req, res) {
    try {
      const userId = req.user.id;
      const perk = await this.getBirthdayPerkUseCase.execute({ userId });
      const { statusCode, body } = ApiResponse.success(perk);
      res.status(statusCode).json(body);
    } catch (error) {
      const { statusCode, body } = ApiResponse.error(error.message, error.statusCode || 500);
      res.status(statusCode).json(body);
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
      const { statusCode, body } = ApiResponse.error(error.message);
      res.status(statusCode).json(body);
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
      const { statusCode, body } = ApiResponse.error(error.message, error.statusCode || 500);
      res.status(statusCode).json(body);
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
      const { statusCode, body } = ApiResponse.error(error.message);
      res.status(statusCode).json(body);
    }
  }

  async getStats(req, res) {
    try {
      const stats = await this.getAppointmentStatsUseCase.execute();
      const { statusCode, body } = ApiResponse.success(stats);
      res.status(statusCode).json(body);
    } catch (error) {
      const { statusCode, body } = ApiResponse.error(error.message, error.statusCode || 500);
      res.status(statusCode).json(body);
    }
  }

  async getAllAppointments(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;
      const status = req.query.status || null;
      const skip = (page - 1) * limit;

      const filter = status ? { status } : {};
      const [docs, total] = await Promise.all([
        AppointmentModel.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate('userId', 'name email phone')
          .populate('serviceId', 'name price durationMin')
          .lean(),
        AppointmentModel.countDocuments(filter)
      ]);

      const { statusCode, body } = ApiResponse.paginated(docs, page, limit, total);
      res.status(statusCode).json(body);
    } catch (error) {
      const { statusCode, body } = ApiResponse.error(error.message, error.statusCode || 500);
      res.status(statusCode).json(body);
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

      const { statusCode, body } = ApiResponse.success(populated);
      res.status(statusCode).json(body);
    } catch (error) {
      const { statusCode, body } = ApiResponse.error(error.message, error.statusCode || 500);
      res.status(statusCode).json(body);
    }
  }

  async cancelAsAdmin(req, res) {
    try {
      const { id } = req.params;
      const { reason } = req.body;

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

      const updated = await AppointmentModel.findByIdAndUpdate(
        id,
        {
          status: 'cancelled',
          cancelledAt: new Date(),
          cancelReason: reason || 'Cancelada por administrador'
        },
        { new: true }
      )
        .populate('userId', 'name email phone')
        .populate('serviceId', 'name price durationMin')
        .lean();

      notifyAppointmentCancelledByAdmin(updated);
      await sendPushToOwner(updated, {
        title: '❌ Cita cancelada',
        body: `Tu cita del ${updated.date} a las ${updated.time} fue cancelada por el administrador.`,
        data: {
          type: 'appointment_cancelled_by_admin',
          appointmentId: updated._id.toString()
        }
      });

      const { statusCode, body } = ApiResponse.success(updated);
      res.status(statusCode).json(body);
    } catch (error) {
      const { statusCode, body } = ApiResponse.error(error.message, error.statusCode || 500);
      res.status(statusCode).json(body);
    }
  }
}
