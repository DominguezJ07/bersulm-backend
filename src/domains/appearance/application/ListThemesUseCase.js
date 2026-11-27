import { THEME_PRESETS } from '../domain/ThemePresets.js';

export class ListThemesUseCase {
  execute() {
    return THEME_PRESETS.map((t) => ({
      key: t.key,
      name: t.name,
      description: t.description,
      dark: t.dark,
      light: t.light,
      decor: t.decor
    }));
  }
}
