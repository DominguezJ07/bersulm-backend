import { formatMemberCode } from '../../src/domains/auth/domain/MemberCode.js';

describe('formatMemberCode', () => {
  it('should format 0 as BS000', () => {
    expect(formatMemberCode(0)).toBe('BS000');
  });

  it('should format 7 as BS007', () => {
    expect(formatMemberCode(7)).toBe('BS007');
  });

  it('should format 999 as BS999', () => {
    expect(formatMemberCode(999)).toBe('BS999');
  });

  it('should format 1000 as BS1000', () => {
    expect(formatMemberCode(1000)).toBe('BS1000');
  });

  it('should format 12345 as BS12345 without truncating', () => {
    expect(formatMemberCode(12345)).toBe('BS12345');
  });

  it('should handle numeric string inputs', () => {
    expect(formatMemberCode('42')).toBe('BS042');
  });

  it('should default to BS000 for invalid inputs', () => {
    expect(formatMemberCode(null)).toBe('BS000');
    expect(formatMemberCode(undefined)).toBe('BS000');
    expect(formatMemberCode('abc')).toBe('BS000');
  });
});
