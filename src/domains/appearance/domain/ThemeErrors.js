import { DomainError } from '../../../shared/domain/DomainError.js';

export class ThemeNotFound extends DomainError {
  constructor(message = 'El tema no existe') {
    super(message, 404);
  }
}

export class InvalidSchedule extends DomainError {
  constructor(message = 'Programación inválida') {
    super(message, 400);
  }
}

export class ScheduleOverlap extends DomainError {
  constructor(message = 'Ya hay un tema programado en esas fechas') {
    super(message, 409);
  }
}

export class ScheduleNotFound extends DomainError {
  constructor(message = 'La programación no existe') {
    super(message, 404);
  }
}
