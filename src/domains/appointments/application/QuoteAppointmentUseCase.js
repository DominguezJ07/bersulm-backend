export class QuoteAppointmentUseCase {
  /**
   * @param {import('./AppointmentPricingService').AppointmentPricingService} pricingService
   */
  constructor(pricingService) {
    this.pricingService = pricingService;
  }

  /**
   * @param {{ userId: string, serviceId: string }} params
   * @returns {Promise<{ originalPrice: number, discountPercent: number, discountAmount: number, finalPrice: number, reason: 'birthday' | null }>}
   */
  async execute({ userId, serviceId }) {
    const quote = await this.pricingService.quote({ userId, serviceId });
    return {
      originalPrice: quote.originalPrice,
      discountPercent: quote.discountPercent,
      discountAmount: quote.discountAmount,
      finalPrice: quote.finalPrice,
      reason: quote.reason
    };
  }
}
