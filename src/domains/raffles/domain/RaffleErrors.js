import { NotFoundError, ConflictError, DomainError } from '../../../shared/domain/DomainError.js';

export class RaffleNotFound extends NotFoundError {
  constructor() {
    super('Raffle not found');
  }
}

export class RaffleAlreadyCompleted extends ConflictError {
  constructor(message = 'El sorteo ya ha sido completado') {
    super(message);
  }
}

export class RaffleNotActive extends ConflictError {
  constructor(message = 'El sorteo no está activo') {
    super(message);
  }
}

export class RaffleParticipantsLocked extends ConflictError {
  constructor(message = 'La lista de participantes ya está cerrada') {
    super(message);
  }
}

export class RaffleNoParticipants extends DomainError {
  constructor(message = 'Agrega al menos un participante') {
    super(message, 400);
  }
}

export class RaffleCannotBeDeleted extends ConflictError {
  constructor(message = 'No se puede eliminar un sorteo real ya realizado') {
    super(message);
  }
}

export class InvalidRaffleDate extends DomainError {
  constructor(message = 'La fecha del sorteo debe ser futura') {
    super(message, 400);
  }
}

export class ParticipantNotFound extends NotFoundError {
  constructor() {
    super('Participant not found in this raffle');
  }
}

export class RaffleNotYetFinished extends DomainError {
  constructor() {
    super(
      'El sorteo aún no ha finalizado su tiempo. Espera a que termine la cuenta regresiva para girar la ruleta.',
      400
    );
  }
}

export class RosterNameTaken extends ConflictError {
  constructor(message = 'Ya existe un participante con ese nombre') {
    super(message);
  }
}

export class RosterParticipantNotFound extends NotFoundError {
  constructor(message = 'Participante no encontrado') {
    super(message);
  }
}
