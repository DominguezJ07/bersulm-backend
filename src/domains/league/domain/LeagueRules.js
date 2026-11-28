import env from '../../../config/env.js';
import { nowInTimezone } from '../../../shared/domain/timezone.js';
import { maskName } from '../../../shared/domain/maskName.js';

export const MAX_MANUAL = 500;
export const TOP_PUBLIC = 20;

/**
 * @param {Array<Object>} [winners]
 * @returns {Array<Object>}
 */
export function mapLeagueWinners(winners) {
  if (!Array.isArray(winners)) return [];

  return winners
    .filter((winner) => Number.isInteger(winner?.position) && Number.isFinite(winner.points))
    .map(({ position, userId, name, displayName, memberCode, points }) => ({
      position,
      userId: typeof userId?.toString === 'function' ? userId.toString() : userId,
      displayName: maskName(name ?? displayName),
      memberCode: memberCode || null,
      points
    }));
}

/**
 * Returns current season 'YYYY-MM' in APP_TIMEZONE (America/Bogota)
 * @param {string} [tz]
 * @returns {string}
 */
export function currentSeason(tz = env.APP_TIMEZONE || 'America/Bogota') {
  const { date } = nowInTimezone(tz);
  return date.slice(0, 7);
}

/**
 * Returns season 'YYYY-MM' for a given 'YYYY-MM-DD' date string or Date
 * @param {string|Date} dateStr
 * @returns {string}
 */
export function seasonFromDate(dateStr) {
  if (!dateStr) return currentSeason();
  if (typeof dateStr === 'string' && /^\d{4}-\d{2}/.test(dateStr)) {
    return dateStr.slice(0, 7);
  }
  if (dateStr instanceof Date) {
    return dateStr.toISOString().slice(0, 7);
  }
  return currentSeason();
}

/**
 * Returns the exact end of season (last day 23:59:59 in America/Bogota) as an ISO string
 * @param {string} [season] - 'YYYY-MM'
 * @returns {string} ISO 8601 string
 */
export function seasonEndsAt(season = currentSeason()) {
  const [yearStr, monthStr] = season.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);

  // Day 0 of next month is the last day of this month
  const lastDay = new Date(year, month, 0).getDate();
  const dayStr = String(lastDay).padStart(2, '0');
  const mStr = String(month).padStart(2, '0');

  // America/Bogota is UTC-5 year-round
  const tzOffset = '-05:00';
  const localDateTimeStr = `${year}-${mStr}-${dayStr}T23:59:59${tzOffset}`;
  return new Date(localDateTimeStr).toISOString();
}

/**
 * Validates manual points range and non-zero constraint
 * @param {number} points
 * @returns {boolean}
 */
export function validatePoints(points) {
  return (
    typeof points === 'number' &&
    Number.isInteger(points) &&
    points !== 0 &&
    points >= -MAX_MANUAL &&
    points <= MAX_MANUAL
  );
}
