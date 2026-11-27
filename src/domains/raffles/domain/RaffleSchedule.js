/**
 * Parse timezone offset string (e.g. '-05:00', '+02:00', '-05') to total minutes.
 * Defaults to -300 minutes (-05:00, Colombia).
 *
 * @param {string} offset
 * @returns {number} Offset in minutes
 */
function parseOffsetMinutes(offset) {
  if (typeof offset !== 'string') return -300;
  const match = offset.match(/^([+-])(\d{1,2}):?(\d{2})?$/);
  if (!match) return -300;
  const sign = match[1] === '-' ? -1 : 1;
  const hours = parseInt(match[2], 10);
  const minutes = match[3] ? parseInt(match[3], 10) : 0;
  return sign * (hours * 60 + minutes);
}

/**
 * Format minutes offset to standard [+-]HH:MM string.
 *
 * @param {number} offsetMinutes
 * @returns {string} e.g. '-05:00'
 */
function formatOffset(offsetMinutes) {
  const sign = offsetMinutes < 0 ? '-' : '+';
  const abs = Math.abs(offsetMinutes);
  const hours = String(Math.floor(abs / 60)).padStart(2, '0');
  const minutes = String(abs % 60).padStart(2, '0');
  return `${sign}${hours}:${minutes}`;
}

/**
 * Build ISO date-time string in target timezone.
 *
 * @param {number} year
 * @param {number} monthIndex (0-11)
 * @param {number} day
 * @param {number} hour
 * @param {string} offsetStr
 * @returns {string}
 */
function buildDateTimeString(year, monthIndex, day, hour, offsetStr) {
  const yyyy = String(year).padStart(4, '0');
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  const hh = String(hour).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:00:00${offsetStr}`;
}

/**
 * Compute the default raffle date (last day of the month at the specified hour in the local offset).
 * If the candidate date has already passed or is now, computes the last day of the following month.
 *
 * @param {Date|string|number} [now=new Date()]
 * @param {{ offset?: string, hour?: number }} [options={}]
 * @returns {Date}
 */
export function computeDefaultRaffleDate(now = new Date(), { offset = '-05:00', hour = 19 } = {}) {
  const nowDate = now instanceof Date ? now : new Date(now);
  const offsetMinutes = parseOffsetMinutes(offset);
  const offsetStr = formatOffset(offsetMinutes);

  // Shift now by offset to get local wall-clock components via UTC getters
  const localMs = nowDate.getTime() + offsetMinutes * 60 * 1000;
  const localDate = new Date(localMs);

  let year = localDate.getUTCFullYear();
  let month = localDate.getUTCMonth();

  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  let candidate = new Date(buildDateTimeString(year, month, lastDay, hour, offsetStr));

  if (candidate.getTime() <= nowDate.getTime()) {
    month += 1;
    if (month > 11) {
      month = 0;
      year += 1;
    }
    const nextLastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    candidate = new Date(buildDateTimeString(year, month, nextLastDay, hour, offsetStr));
  }

  return candidate;
}
