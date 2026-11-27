import { ValidationError } from '../../../shared/domain/DomainError.js';

export class UpdateProfileUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute({ userId, name, phone, avatar, birthday }) {
    if (!name || name.trim() === '') {
      throw new ValidationError('El nombre es requerido');
    }
    const updateData = {
      name: name.trim(),
      phone: phone?.trim() || ''
    };
    if (avatar !== undefined) updateData.avatar = avatar;
    if (birthday !== undefined) updateData.birthday = birthday;

    const updated = await this.userRepository.updateProfile(userId, updateData);
    const { passwordHash, fcmTokens, ...userResponse } = updated;
    return userResponse;
  }
}
