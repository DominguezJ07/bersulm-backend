import pino from 'pino';
import {
  AppointmentNotFound,
  InvalidStatusTransition,
  AppointmentAlreadyFinished
} from '../domain/AppointmentErrors.js';
import { ForbiddenError, ConflictError } from '../../../shared/domain/DomainError.js';

const logger = pino({ name: 'appointments' });

const ALLOWED_ADMIN_TRANSITIONS = {
  pending: ['confirmed'],
  confirmed: ['completed'],
  completed: [],
  cancelled: []
};

export class UpdateAppointmentStatusUseCase {
  /**
   * @param {import('../domain/IAppointmentRepository').IAppointmentRepository} appointmentRepository
   * @param {import('../../loyalty/application/AddVisitUseCase').AddVisitUseCase} [addVisitUseCase]
   * @param {import('../../league/application/AwardAppointmentPointsUseCase').AwardAppointmentPointsUseCase} [awardLeaguePointsUseCase]
   * @param {import('../../services/domain/IServiceRepository').IServiceRepository} [serviceRepository]
   */
  constructor(
    appointmentRepository,
    addVisitUseCase = null,
    awardLeaguePointsUseCase = null,
    serviceRepository = null
  ) {
    this.appointmentRepository = appointmentRepository;
    this.addVisitUseCase = addVisitUseCase;
    this.awardLeaguePointsUseCase = awardLeaguePointsUseCase;
    this.serviceRepository = serviceRepository;
  }

  async execute({ appointmentId, newStatus, adminUser }) {
    if (!adminUser || adminUser.role !== 'admin') {
      throw new ForbiddenError('Solo los administradores pueden cambiar el estado de las citas');
    }

    const validStatuses = ['confirmed', 'completed'];
    if (!validStatuses.includes(newStatus)) {
      throw new InvalidStatusTransition('?', newStatus);
    }

    const appointment = await this.appointmentRepository.findById(appointmentId);
    if (!appointment) {
      throw new AppointmentNotFound();
    }

    if (appointment.status === 'completed' || appointment.status === 'cancelled') {
      throw new AppointmentAlreadyFinished();
    }

    const allowedNext = ALLOWED_ADMIN_TRANSITIONS[appointment.status] || [];
    if (!allowedNext.includes(newStatus)) {
      throw new InvalidStatusTransition(appointment.status, newStatus);
    }

    const updated = await this.appointmentRepository.updateStatusIfCurrent(
      appointmentId,
      appointment.status,
      newStatus
    );

    if (!updated) {
      throw new ConflictError('La cita ya fue actualizada');
    }

    let resultAppointment = updated;
    let loyaltyVisitSuccess = false;
    let leagueSeasonClosed = false;

    // Efecto secundario 1: sumar visita de fidelidad SOLO al cliente
    if (newStatus === 'completed' && this.addVisitUseCase) {
      if (appointment.loyaltyVisitAdded) {
        loyaltyVisitSuccess = true;
      } else {
        try {
          await this.addVisitUseCase.execute(appointment.userId);
          loyaltyVisitSuccess = true;
        } catch (err) {
          logger.error({ err, appointmentId }, 'Error al sumar visita de fidelidad automática');
        }

        if (this.appointmentRepository.setLoyaltyVisitAdded) {
          try {
            const withLoyalty = await this.appointmentRepository.setLoyaltyVisitAdded(
              appointmentId,
              loyaltyVisitSuccess
            );
            if (withLoyalty) {
              resultAppointment = withLoyalty;
            }
          } catch (err) {
            logger.error({ err, appointmentId }, 'Error al guardar el resultado de la visita de fidelidad');
          }
        }
      }
    }

    // Efecto secundario 2: Liga Bersulm (puntos automáticos según servicio)
    if (newStatus === 'completed' && this.awardLeaguePointsUseCase) {
      try {
        let serviceLeaguePoints = 0;
        let service = null;
        if (this.serviceRepository) {
          service = await this.serviceRepository.findById(appointment.serviceId);
          serviceLeaguePoints = service?.leaguePoints || 0;
        } else if (appointment.service?.leaguePoints !== undefined) {
          service = appointment.service;
          serviceLeaguePoints = appointment.service.leaguePoints;
        }

        const { awarded, seasonClosed } = await this.awardLeaguePointsUseCase.execute({
          appointment: { ...(updated?.toObject ? updated.toObject() : updated), serviceName: service?.name },
          serviceLeaguePoints
        });
        leagueSeasonClosed = seasonClosed === true;

        if (this.appointmentRepository.setLeaguePointsAwarded) {
          const withPoints = await this.appointmentRepository.setLeaguePointsAwarded(appointmentId, awarded);
          if (withPoints) {
            resultAppointment = withPoints;
          } else {
            resultAppointment.leaguePointsAwarded = awarded;
          }
        } else {
          resultAppointment.leaguePointsAwarded = awarded;
        }
      } catch (err) {
        console.error('Error al otorgar puntos de Liga automática:', err);
      }
    }

    if (newStatus === 'completed') {
      resultAppointment.loyaltyVisitAdded = loyaltyVisitSuccess;
      if (leagueSeasonClosed) resultAppointment.leagueSeasonClosed = true;
    }

    return resultAppointment;
  }
}
