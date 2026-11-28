import { resolveActiveTheme } from '../domain/ThemeResolver.js';
import { findPreset, DEFAULT_THEME_KEY } from '../domain/ThemePresets.js';

export class GetActiveThemeUseCase {
  constructor(appearanceRepository) {
    this.appearanceRepository = appearanceRepository;
    this._cache = null;
  }

  invalidate() {
    this._cache = null;
  }

  async execute(now = new Date()) {
    const nowDate = now instanceof Date ? now : new Date(now);
    const nowTime = nowDate.getTime();

    if (this._cache && this._cache.expiresAt > nowTime) {
      return this._cache.value;
    }

    const [manual, schedules] = await Promise.all([
      this.appearanceRepository.getManual(),
      this.appearanceRepository.findActiveSchedules(nowDate)
    ]);

    const resolved = resolveActiveTheme({ manual, schedules, now: nowDate });
    const preset = findPreset(resolved.key) || findPreset(DEFAULT_THEME_KEY);

    const result = {
      key: preset.key,
      name: preset.name,
      source: resolved.source,
      validUntil: resolved.validUntil,
      dark: preset.dark,
      light: preset.light,
      decor: preset.decor
    };

    // Desde el tema predeterminado, un horario puede empezar antes de que venza la caché.
    this._cache =
      resolved.source === 'default'
        ? null
        : {
            value: result,
            expiresAt: Math.min(nowTime + 60_000, resolved.validUntil?.getTime() ?? Infinity)
          };

    return result;
  }
}
