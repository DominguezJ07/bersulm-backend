export class SendTestPushUseCase {
  /**
   * @param {import('../../auth/domain/IUserRepository.js').IUserRepository} userRepository
   * @param {import('../../../shared/infrastructure/firebase/FirebaseService.js').FirebaseService} pushService
   */
  constructor(userRepository, pushService) {
    this.userRepository = userRepository;
    this.pushService = pushService;
  }

  /**
   * @param {string} adminId
   * @returns {Promise<{ tokens: number, sent: number, failed: number, errors: string[] }>}
   */
  async execute(adminId) {
    const tokens = await this.userRepository.findFcmTokensByUserId(adminId);
    const result = await this.pushService.sendMulticast(tokens, {
      title: 'BERSULM · Notificación de prueba',
      body: 'Si ves este mensaje, las notificaciones push están funcionando.',
      data: { type: 'test_push' }
    });

    if (result.invalidTokens.length > 0) {
      await this.userRepository.removeFcmTokens(adminId, result.invalidTokens);
    }

    return { tokens: result.total, sent: result.success, failed: result.failure, errors: result.errors };
  }
}
