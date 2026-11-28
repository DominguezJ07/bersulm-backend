import { Birthday } from '../domain/Birthday.js';
import { ConflictError, NotFoundError } from '../../../shared/domain/DomainError.js';

export class SetBirthdayUseCase {
  /**
   * @param {import('../domain/IUserRepository').IUserRepository} userRepository
   */
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  /**
   * @param {string} userId
   * @param {{ month: number, day: number } | null | undefined} birthdayInput
   * @param {{ isAdmin?: boolean }} [options]
   * @returns {Promise<{ birthday: { month: number, day: number } | null }>}
   */
  async execute(userId, birthdayInput, { isAdmin = false } = {}) {
    const birthday = birthdayInput === null || birthdayInput === undefined ? null : Birthday.create(birthdayInput);
    const user = await this.userRepository.setBirthday(userId, birthday, { isAdmin });
    if (user) return { birthday: user.birthday };

    if (!isAdmin && (await this.userRepository.findById(userId))) {
      throw new ConflictError('Tu cumpleaños ya fue registrado. Si necesitas corregirlo, pídelo en la barbería.');
    }

    throw new NotFoundError('Usuario no encontrado');
  }
}
