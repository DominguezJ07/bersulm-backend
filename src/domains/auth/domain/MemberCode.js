/**
 * Formats a sequence number into a member code: 'BS' + at least 3 digits.
 *
 * Examples:
 * formatMemberCode(0)    → 'BS000'
 * formatMemberCode(7)    → 'BS007'
 * formatMemberCode(999)  → 'BS999'
 * formatMemberCode(1000) → 'BS1000'
 *
 * @param {number|string} n
 * @returns {string}
 */
export function formatMemberCode(n) {
  const num = Number(n);
  const safeNum = Number.isFinite(num) && num >= 0 ? num : 0;
  return 'BS' + String(safeNum).padStart(3, '0');
}
