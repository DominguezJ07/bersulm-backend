import { DEFAULT_THEME_KEY, findPreset } from './ThemePresets.js';

/**
 * Resuelve el tema activo según prioridad: manual > schedule > default.
 * @param {Object} params
 * @param {{ themeKey: string, until: Date | string | null } | null} [params.manual]
 * @param {Array<{ themeKey: string, startsAt: Date | string, endsAt: Date | string }>} [params.schedules]
 * @param {Date | string | number} [params.now]
 * @returns {{ key: string, source: 'manual' | 'schedule' | 'default', validUntil: Date | null }}
 */
export function resolveActiveTheme({ manual, schedules, now = new Date() } = {}) {
  const nowDate = now instanceof Date ? now : new Date(now);

  // 1. Manual si existe y (until es null o until > now)
  if (manual && manual.themeKey) {
    const untilDate = manual.until ? (manual.until instanceof Date ? manual.until : new Date(manual.until)) : null;
    const isManualActive = untilDate === null || untilDate > nowDate;

    if (isManualActive) {
      if (findPreset(manual.themeKey)) {
        return {
          key: manual.themeKey,
          source: 'manual',
          validUntil: untilDate
        };
      }
      return {
        key: DEFAULT_THEME_KEY,
        source: 'default',
        validUntil: null
      };
    }
  }

  // 2. Schedule con startsAt <= now < endsAt
  if (Array.isArray(schedules) && schedules.length > 0) {
    const activeSchedule = schedules.find((s) => {
      const startsAt = s.startsAt instanceof Date ? s.startsAt : new Date(s.startsAt);
      const endsAt = s.endsAt instanceof Date ? s.endsAt : new Date(s.endsAt);
      return startsAt <= nowDate && nowDate < endsAt;
    });

    if (activeSchedule) {
      if (findPreset(activeSchedule.themeKey)) {
        const endsAt = activeSchedule.endsAt instanceof Date ? activeSchedule.endsAt : new Date(activeSchedule.endsAt);
        return {
          key: activeSchedule.themeKey,
          source: 'schedule',
          validUntil: endsAt
        };
      }
      return {
        key: DEFAULT_THEME_KEY,
        source: 'default',
        validUntil: null
      };
    }
  }

  // 3. Default fallback
  return {
    key: DEFAULT_THEME_KEY,
    source: 'default',
    validUntil: null
  };
}
