import { DomainError } from '../../../shared/domain/DomainError.js';
import { CANCEL_MIN_MINUTES, MAX_ACTIVE_APPOINTMENTS } from './BookingRules.js';

export class SlotNotAvailable extends DomainError {
  constructor() {
    super('Esa hora acaba de ocuparse, elige otra.', 409);
  }
}

export class ActiveAppointmentsLimitReached extends DomainError {
  constructor() {
    super(
      `Ya tienes ${MAX_ACTIVE_APPOINTMENTS} reservas activas. Cancela una o espera a que se complete para reservar otra.`,
      409,
      'ACTIVE_APPOINTMENTS_LIMIT'
    );
  }
}

export class CancelTooLate extends DomainError {
  constructor() {
    const limit = CANCEL_MIN_MINUTES === 120 ? '2 horas' : `${CANCEL_MIN_MINUTES} minutos`;
    super(`Faltan menos de ${limit}. Escríbenos por WhatsApp para cancelar.`, 409, 'CANCEL_TOO_LATE');
  }
}

export class AppointmentNotFound extends DomainError {
  constructor() {
    super('Cita no encontrada', 404);
  }
}

export class CannotCancelPastAppointment extends DomainError {
  constructor() {
    super('No se puede cancelar una cita pasada o completada', 400);
  }
}

export class InvalidStatusTransition extends DomainError {
  constructor(from, to) {
    super(`No se puede cambiar el estado de '${from}' a '${to}'`, 400);
  }
}

export class AppointmentAlreadyFinished extends DomainError {
  constructor() {
    super('La cita ya está completada o cancelada', 400);
  }
}

export class BirthdayDiscountAlreadyUsed extends DomainError {
  constructor() {
    super('Ya usaste tu descuento de cumpleaños este año', 400);
  }
}
