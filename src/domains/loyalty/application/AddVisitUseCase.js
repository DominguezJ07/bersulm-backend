export class AddVisitUseCase {
  /**
   * @param {import('../domain/ILoyaltyRepository').ILoyaltyRepository} loyaltyRepository
   */
  constructor(loyaltyRepository) {
    this.loyaltyRepository = loyaltyRepository;
  }

  /**
   * @param {string} userId
   * @returns {Promise<import('../domain/LoyaltyCard.entity').LoyaltyCard>}
   */
  async execute(userId) {
    const card = await this.loyaltyRepository.incrementVisit(userId);
    if (card.visits >= 5) {
      await this.loyaltyRepository.markRewardPendingIfReached(userId);
    }
    return await this.loyaltyRepository.findByUserId(userId);
  }
}
