import {
  BirthdayDiscountPolicy,
  DISCOUNT_PERCENT,
  ELIGIBLE_CATEGORIES
} from '../../src/domains/appointments/domain/BirthdayDiscountPolicy.js';

describe('BirthdayDiscountPolicy', () => {
  const corteService = { category: 'corte', price: 100 };
  const barbaService = { category: 'barba', price: 100 };

  it('should apply birthday discount for corte on birthday', () => {
    const result = BirthdayDiscountPolicy.evaluate({
      birthday: { month: 5, day: 20 },
      service: corteService,
      today: { year: 2026, month: 5, day: 20 },
      alreadyUsedThisYear: false
    });
    expect(result).toEqual({ applies: true, percent: DISCOUNT_PERCENT, reason: 'birthday' });
  });

  it('should not apply discount for non-eligible category', () => {
    const result = BirthdayDiscountPolicy.evaluate({
      birthday: { month: 5, day: 20 },
      service: barbaService,
      today: { year: 2026, month: 5, day: 20 },
      alreadyUsedThisYear: false
    });
    expect(result).toEqual({ applies: false, percent: 0, reason: null });
  });

  it('should not apply discount when it is not the birthday', () => {
    const result = BirthdayDiscountPolicy.evaluate({
      birthday: { month: 5, day: 20 },
      service: corteService,
      today: { year: 2026, month: 6, day: 20 },
      alreadyUsedThisYear: false
    });
    expect(result.applies).toBe(false);
  });

  it('should not apply discount when already used this year', () => {
    const result = BirthdayDiscountPolicy.evaluate({
      birthday: { month: 5, day: 20 },
      service: corteService,
      today: { year: 2026, month: 5, day: 20 },
      alreadyUsedThisYear: true
    });
    expect(result.applies).toBe(false);
  });

  it('should not apply discount when birthday is missing', () => {
    const result = BirthdayDiscountPolicy.evaluate({
      birthday: null,
      service: corteService,
      today: { year: 2026, month: 5, day: 20 },
      alreadyUsedThisYear: false
    });
    expect(result.applies).toBe(false);
  });

  describe('compute', () => {
    it('should compute 20% discount correctly', () => {
      const result = BirthdayDiscountPolicy.compute(100, 20);
      expect(result).toEqual({ discountAmount: 20, finalPrice: 80 });
    });

    it('should round to two decimals', () => {
      const result = BirthdayDiscountPolicy.compute(33.33, 20);
      expect(result.discountAmount).toBe(6.67);
      expect(result.finalPrice).toBe(26.66);
    });
  });
});
