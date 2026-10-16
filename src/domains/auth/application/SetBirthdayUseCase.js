import { Birthday } from '../domain/Birthday.js';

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
   * @returns {Promise<{ birthday: { month: number, day: number } | null }>}
   */
  async execute(userId, birthdayInput) {
    if (birthdayInput === null || birthdayInput === undefined) {
      await this.userRepository.setBirthday(userId, null);
      return { birthday: null };
    }

    const birthday = Birthday.create(birthdayInput);
    const user = await this.userRepository.setBirthday(userId, birthday);
    return { birthday: user.birthday };
  }
}
