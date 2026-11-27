import { DomainError } from '../../../shared/domain/DomainError.js';

export class LeagueValidationError extends DomainError {
  constructor(message = 'Error de validación en Liga') {
    super(message, 400);
  }
}

export class LeagueUserNotEligible extends DomainError {
  constructor(message = 'El usuario no es elegible para participar en la Liga') {
    super(message, 400);
  }
}

export class InsufficientLeaguePoints extends DomainError {
  constructor(availablePoints = 0) {
    super(`El cliente solo tiene ${availablePoints} puntos este mes`, 400);
    this.availablePoints = availablePoints;
  }
}
