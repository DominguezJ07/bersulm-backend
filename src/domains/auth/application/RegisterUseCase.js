import { User } from '../domain/User.entity.js';
import { Birthday } from '../domain/Birthday.js';
import { UserAlreadyExists } from '../domain/AuthErrors.js';

export class RegisterUseCase {
  /**
   * @param {import('../domain/IUserRepository').IUserRepository} userRepository
   * @param {import('../../../shared/infrastructure/bcrypt/BcryptService.js').BcryptService} bcryptService
   */
  constructor(userRepository, bcryptService) {
    this.userRepository = userRepository;
    this.bcryptService = bcryptService;
  }

  /**
   * @param {Object} userData
   * @param {string} userData.name
   * @param {string} userData.email
   * @param {string} userData.phone
   * @param {string} userData.password
   * @param {{ month: number, day: number } | null} [userData.birthday]
   * @returns {Promise<User>}
   */
  async execute({ name, email, phone, password, birthday }) {
    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await this.userRepository.findByEmail(normalizedEmail);
    if (existingUser) {
      throw new UserAlreadyExists();
    }

    const passwordHash = await this.bcryptService.hash(password);

    const userProps = {
      name,
      email: normalizedEmail,
      phone,
      passwordHash
    };

    if (birthday !== undefined && birthday !== null) {
      userProps.birthday = Birthday.create(birthday);
    }

    const user = User.create(userProps);

    return await this.userRepository.save(user);
  }
}
