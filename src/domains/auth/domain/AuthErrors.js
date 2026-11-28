import { DomainError, NotFoundError } from '../../../shared/domain/DomainError.js';

export class UserNotFound extends NotFoundError {
  constructor() {
    super('User not found');
  }
}

export class InvalidCredentials extends DomainError {
  constructor() {
    super('Invalid email or password', 401);
  }
}

export class UserAlreadyExists extends DomainError {
  constructor() {
    super('A user with this email already exists', 409);
  }
}

export class AccountBlockedError extends DomainError {
  constructor() {
    super('Tu cuenta está bloqueada. Contacta a la barbería.', 403, 'ACCOUNT_BLOCKED');
  }
}

export class TooManyLoginAttempts extends DomainError {
  constructor(minutes) {
    super(`Demasiados intentos. Intenta de nuevo en ${minutes} minutos.`, 429, 'TOO_MANY_ATTEMPTS');
  }
}
