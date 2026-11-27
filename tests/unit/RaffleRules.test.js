import { maskWinnerName, computePhase, canEditParticipants } from '../../src/domains/raffles/domain/RaffleRules.js';

describe('RaffleRules domain functions', () => {
  describe('maskWinnerName', () => {
    it('should format full names with first name and second name initial', () => {
      expect(maskWinnerName('Juan Pérez Gómez')).toBe('Juan P.');
      expect(maskWinnerName('Ana López')).toBe('Ana L.');
    });

    it('should return the same name if only one word is given', () => {
      expect(maskWinnerName('Carlos')).toBe('Carlos');
    });

    it('should return "Ganador" when name is empty or undefined', () => {
      expect(maskWinnerName('')).toBe('Ganador');
      expect(maskWinnerName('   ')).toBe('Ganador');
      expect(maskWinnerName(null)).toBe('Ganador');
      expect(maskWinnerName(undefined)).toBe('Ganador');
    });
  });

  describe('computePhase', () => {
    const now = new Date('2026-10-15T12:00:00Z');

    it('should return "cancelled" when raffle status is cancelled', () => {
      expect(computePhase({ status: 'cancelled' }, now)).toBe('cancelled');
    });

    it('should return "completed" when raffle status is completed', () => {
      expect(computePhase({ status: 'completed' }, now)).toBe('completed');
    });

    it('should return "scheduled" when raffleDate is in the future (Date object)', () => {
      expect(computePhase({ status: 'active', raffleDate: new Date('2026-10-20T12:00:00Z') }, now)).toBe('scheduled');
    });

    it('should return "scheduled" when raffleDate is in the future (string ISO)', () => {
      expect(computePhase({ status: 'active', raffleDate: '2026-10-20T12:00:00Z' }, now)).toBe('scheduled');
    });

    it('should return "ready" when raffleDate is in the past or now (Date object)', () => {
      expect(computePhase({ status: 'active', raffleDate: new Date('2026-10-10T12:00:00Z') }, now)).toBe('ready');
      expect(computePhase({ status: 'active', raffleDate: now }, now)).toBe('ready');
    });

    it('should return "ready" when raffleDate is in the past or now (string ISO)', () => {
      expect(computePhase({ status: 'active', raffleDate: '2026-10-10T12:00:00Z' }, now)).toBe('ready');
      expect(computePhase({ status: 'active', raffleDate: '2026-10-15T12:00:00Z' }, now)).toBe('ready');
    });
  });

  describe('canEditParticipants', () => {
    it('should return true when status is active, even if raffleDate is in the past', () => {
      expect(canEditParticipants({ status: 'active', raffleDate: new Date('2026-10-10T12:00:00Z') })).toBe(true);
      expect(canEditParticipants({ status: 'active', raffleDate: '2026-10-10T12:00:00Z' })).toBe(true);
    });

    it('should return true when status is active and raffleDate is in the future', () => {
      expect(canEditParticipants({ status: 'active', raffleDate: new Date('2026-10-20T12:00:00Z') })).toBe(true);
    });

    it('should return false when raffle status is completed or cancelled', () => {
      expect(canEditParticipants({ status: 'completed', raffleDate: new Date('2026-10-20T12:00:00Z') })).toBe(false);
      expect(canEditParticipants({ status: 'cancelled', raffleDate: new Date('2026-10-20T12:00:00Z') })).toBe(false);
      expect(canEditParticipants(null)).toBe(false);
      expect(canEditParticipants(undefined)).toBe(false);
    });
  });
});
