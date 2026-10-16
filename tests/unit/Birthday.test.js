import { Birthday } from '../../src/domains/auth/domain/Birthday.js';
import { ValidationError } from '../../src/shared/domain/DomainError.js';

describe('Birthday', () => {
  describe('create', () => {
    it('should create a valid birthday', () => {
      expect(Birthday.create({ month: 5, day: 20 })).toEqual({ month: 5, day: 20 });
    });

    it('should allow 29/02', () => {
      expect(Birthday.create({ month: 2, day: 29 })).toEqual({ month: 2, day: 29 });
    });

    it('should reject invalid month', () => {
      expect(() => Birthday.create({ month: 13, day: 1 })).toThrow(ValidationError);
      expect(() => Birthday.create({ month: 0, day: 1 })).toThrow(ValidationError);
      expect(() => Birthday.create({ month: '5', day: 1 })).toThrow(ValidationError);
    });

    it('should reject invalid day', () => {
      expect(() => Birthday.create({ month: 2, day: 30 })).toThrow(ValidationError);
      expect(() => Birthday.create({ month: 4, day: 31 })).toThrow(ValidationError);
      expect(() => Birthday.create({ month: 1, day: 0 })).toThrow(ValidationError);
    });
  });

  describe('matches', () => {
    it('should match exact month and day', () => {
      expect(Birthday.matches({ month: 5, day: 20 }, { year: 2026, month: 5, day: 20 })).toBe(true);
      expect(Birthday.matches({ month: 5, day: 20 }, { year: 2026, month: 5, day: 21 })).toBe(false);
    });

    it('should treat 29/02 as 28/02 in non-leap years', () => {
      expect(Birthday.matches({ month: 2, day: 29 }, { year: 2024, month: 2, day: 29 })).toBe(true);
      expect(Birthday.matches({ month: 2, day: 29 }, { year: 2025, month: 2, day: 28 })).toBe(true);
      expect(Birthday.matches({ month: 2, day: 29 }, { year: 2025, month: 2, day: 29 })).toBe(false);
    });
  });
});
