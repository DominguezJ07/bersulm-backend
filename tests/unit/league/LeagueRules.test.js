import {
  currentSeason,
  seasonFromDate,
  seasonEndsAt,
  validatePoints,
  MAX_MANUAL,
  TOP_PUBLIC
} from '../../../src/domains/league/domain/LeagueRules.js';

describe('LeagueRules domain logic', () => {
  it('currentSeason returns a valid YYYY-MM string', () => {
    const season = currentSeason();
    expect(season).toMatch(/^\d{4}-\d{2}$/);
  });

  it('seasonFromDate parses YYYY-MM-DD or Date object correctly', () => {
    expect(seasonFromDate('2026-06-15')).toBe('2026-06');
    expect(seasonFromDate('2027-01-01')).toBe('2027-01');
    expect(seasonFromDate(new Date('2026-12-25T12:00:00Z'))).toBe('2026-12');
  });

  it('seasonEndsAt returns ISO string for the end of the month at 23:59:59 America/Bogota', () => {
    const endsAt = seasonEndsAt('2026-02'); // Feb 2026 has 28 days
    // 2026-02-28T23:59:59-05:00 is 2026-03-01T04:59:59.000Z
    expect(endsAt).toBe(new Date('2026-02-28T23:59:59-05:00').toISOString());

    const endsAtJune = seasonEndsAt('2026-06'); // June has 30 days
    expect(endsAtJune).toBe(new Date('2026-06-30T23:59:59-05:00').toISOString());
  });

  it('validatePoints verifies range between -500 and 500 excluding 0', () => {
    expect(validatePoints(50)).toBe(true);
    expect(validatePoints(-50)).toBe(true);
    expect(validatePoints(MAX_MANUAL)).toBe(true);
    expect(validatePoints(-MAX_MANUAL)).toBe(true);

    expect(validatePoints(0)).toBe(false);
    expect(validatePoints(501)).toBe(false);
    expect(validatePoints(-501)).toBe(false);
    expect(validatePoints(10.5)).toBe(false);
    expect(validatePoints('50')).toBe(false);
    expect(validatePoints(null)).toBe(false);
  });

  it('exports expected constants', () => {
    expect(MAX_MANUAL).toBe(500);
    expect(TOP_PUBLIC).toBe(20);
  });
});
