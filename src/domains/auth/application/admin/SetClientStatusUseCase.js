import { NotFoundError, ValidationError } from '../../../../shared/domain/DomainError.js';

export class SetClientStatusUseCase {
  /**
   * @param {import('../../domain/IUserRepository').IUserRepository} userRepository
   * @param {import('../../domain/IUserStatusCache').IUserStatusCache} [userStatusCache]
   */
  constructor(userRepository, userStatusCache = null) {
    this.userRepository = userRepository;
    this.userStatusCache = userStatusCache;
  }

  async execute(userId, { isActive }) {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('Usuario no encontrado');
    }

    if (user.role === 'admin') {
      throw new ValidationError('No se puede modificar el estado de un administrador');
    }

    const updated = await this.userRepository.setActive(userId, Boolean(isActive));
    if (this.userStatusCache) {
      if (typeof this.userStatusCache.set === 'function') {
        this.userStatusCache.set(userId, updated.isActive);
      } else if (typeof this.userStatusCache.invalidate === 'function') {
        this.userStatusCache.invalidate(userId);
      }
    }

    return {
      _id: updated._id.toString(),
      name: updated.name,
      isActive: updated.isActive
    };
  }
}
