export const DEFAULT_THEME_KEY = 'original';
export const THEME_PRESETS = Object.freeze([
  {
    key: 'original',
    name: 'Original BERSULM',
    description: 'Dorado y café, la identidad de siempre.',
    dark: {
      accent: '#f5a623',
      accentText: '#f5a623',
      onAccent: '#1a1208',
      bgPrimary: '#1a1208',
      bgSecondary: '#2a1f0e',
      bgTertiary: '#1f150c',
      bgCard: '#2a1f0e',
      textPrimary: '#ffffff',
      textSecondary: '#cccccc',
      textMuted: '#999999',
      border: 'rgba(245, 166, 35, 0.22)'
    },
    light: {
      accent: '#f5a623',
      accentText: '#8a5500',
      onAccent: '#1a1208',
      bgPrimary: '#f5f1ec',
      bgSecondary: '#ede8e1',
      bgTertiary: '#e4ddd4',
      bgCard: '#ede8e1',
      textPrimary: '#1a1208',
      textSecondary: '#4a3728',
      textMuted: '#6b5a48',
      border: 'rgba(26, 18, 8, 0.16)'
    },
    decor: { announcement: null, heroEyebrow: null, heroImageUrl: null }
  },
  {
    key: 'amor-amistad',
    name: 'Amor y Amistad',
    description: 'Rosa y vino para septiembre.',
    dark: {
      accent: '#fb7185',
      accentText: '#fb7185',
      onAccent: '#1f0a12',
      bgPrimary: '#1a0a10',
      bgSecondary: '#2b111b',
      bgTertiary: '#220d15',
      bgCard: '#2b111b',
      textPrimary: '#ffffff',
      textSecondary: '#f1d5dc',
      textMuted: '#b48f99',
      border: 'rgba(251, 113, 133, 0.22)'
    },
    light: {
      accent: '#e11d48',
      accentText: '#be123c',
      onAccent: '#ffffff',
      bgPrimary: '#fdf2f4',
      bgSecondary: '#fae3e8',
      bgTertiary: '#f6d9df',
      bgCard: '#fae3e8',
      textPrimary: '#2b0a14',
      textSecondary: '#5c2a38',
      textMuted: '#86505f',
      border: 'rgba(43, 10, 20, 0.16)'
    },
    decor: {
      announcement: '💝 Mes del Amor y la Amistad: regala un corte',
      heroEyebrow: 'Mes del Amor y la Amistad',
      heroImageUrl: null
    }
  },
  {
    key: 'halloween',
    name: 'Halloween',
    description: 'Naranja y morado para octubre.',
    dark: {
      accent: '#fb923c',
      accentText: '#fb923c',
      onAccent: '#160b1f',
      bgPrimary: '#120a1a',
      bgSecondary: '#21132f',
      bgTertiary: '#190e26',
      bgCard: '#21132f',
      textPrimary: '#ffffff',
      textSecondary: '#ddd0ea',
      textMuted: '#a593b8',
      border: 'rgba(251, 146, 60, 0.22)'
    },
    light: {
      accent: '#ea580c',
      accentText: '#9a3412',
      onAccent: '#1f1029',
      bgPrimary: '#fbf5ef',
      bgSecondary: '#f3e7db',
      bgTertiary: '#ecdccd',
      bgCard: '#f3e7db',
      textPrimary: '#1f1029',
      textSecondary: '#4a3358',
      textMuted: '#6e5a7c',
      border: 'rgba(31, 16, 41, 0.16)'
    },
    decor: {
      announcement: '🎃 Temporada de Halloween en BERSULM',
      heroEyebrow: 'Edición Halloween',
      heroImageUrl: null
    }
  },
  {
    key: 'navidad',
    name: 'Navidad',
    description: 'Rojo y verde para diciembre.',
    dark: {
      accent: '#dc2626',
      accentText: '#f87171',
      onAccent: '#ffffff',
      bgPrimary: '#0b1a12',
      bgSecondary: '#12281c',
      bgTertiary: '#0f2117',
      bgCard: '#12281c',
      textPrimary: '#ffffff',
      textSecondary: '#d3e6da',
      textMuted: '#94b3a0',
      border: 'rgba(220, 38, 38, 0.22)'
    },
    light: {
      accent: '#dc2626',
      accentText: '#b91c1c',
      onAccent: '#ffffff',
      bgPrimary: '#f4f8f4',
      bgSecondary: '#e5efe7',
      bgTertiary: '#d9e7dc',
      bgCard: '#e5efe7',
      textPrimary: '#0b1f14',
      textSecondary: '#2f4a3a',
      textMuted: '#55705f',
      border: 'rgba(11, 31, 20, 0.16)'
    },
    decor: {
      announcement: '🎄 Reserva tu corte para las fiestas',
      heroEyebrow: 'Temporada navideña',
      heroImageUrl: null
    }
  },
  {
    key: 'ano-nuevo',
    name: 'Año Nuevo',
    description: 'Champaña y azul noche para cerrar el año.',
    dark: {
      accent: '#e5c07b',
      accentText: '#e5c07b',
      onAccent: '#0b0d14',
      bgPrimary: '#0b0d14',
      bgSecondary: '#161b28',
      bgTertiary: '#10141e',
      bgCard: '#161b28',
      textPrimary: '#ffffff',
      textSecondary: '#d5d9e3',
      textMuted: '#9aa1b2',
      border: 'rgba(229, 192, 123, 0.22)'
    },
    light: {
      accent: '#b8892f',
      accentText: '#7d5a17',
      onAccent: '#0f1320',
      bgPrimary: '#f7f6f2',
      bgSecondary: '#ecebe4',
      bgTertiary: '#e3e1d6',
      bgCard: '#ecebe4',
      textPrimary: '#0f1320',
      textSecondary: '#343b4f',
      textMuted: '#5d6478',
      border: 'rgba(15, 19, 32, 0.16)'
    },
    decor: { announcement: '✨ Empieza el año con estilo', heroEyebrow: 'Año nuevo, nuevo estilo', heroImageUrl: null }
  },
  {
    key: 'dia-padre',
    name: 'Día del Padre',
    description: 'Azul acero para junio.',
    dark: {
      accent: '#60a5fa',
      accentText: '#60a5fa',
      onAccent: '#0b1220',
      bgPrimary: '#0b1220',
      bgSecondary: '#14203a',
      bgTertiary: '#0f192e',
      bgCard: '#14203a',
      textPrimary: '#ffffff',
      textSecondary: '#d0dbee',
      textMuted: '#93a3bf',
      border: 'rgba(96, 165, 250, 0.22)'
    },
    light: {
      accent: '#2563eb',
      accentText: '#1d4ed8',
      onAccent: '#ffffff',
      bgPrimary: '#f3f6fb',
      bgSecondary: '#e4ebf6',
      bgTertiary: '#d8e2f1',
      bgCard: '#e4ebf6',
      textPrimary: '#0b1220',
      textSecondary: '#2c3a55',
      textMuted: '#54627e',
      border: 'rgba(11, 18, 32, 0.16)'
    },
    decor: {
      announcement: '👔 Junio, mes del Día del Padre',
      heroEyebrow: 'Especial Día del Padre',
      heroImageUrl: null
    }
  },
  {
    key: 'seleccion',
    name: 'Selección Colombia',
    description: 'Amarillo y azul para días de partido.',
    dark: {
      accent: '#fcd116',
      accentText: '#fcd116',
      onAccent: '#0a1433',
      bgPrimary: '#0a1433',
      bgSecondary: '#13224d',
      bgTertiary: '#0e1b3f',
      bgCard: '#13224d',
      textPrimary: '#ffffff',
      textSecondary: '#d3daf0',
      textMuted: '#97a3c8',
      border: 'rgba(252, 209, 22, 0.22)'
    },
    light: {
      accent: '#fcd116',
      accentText: '#6b5500',
      onAccent: '#0a1433',
      bgPrimary: '#f6f7fb',
      bgSecondary: '#e8ebf5',
      bgTertiary: '#dde2f0',
      bgCard: '#e8ebf5',
      textPrimary: '#0a1433',
      textSecondary: '#2a3866',
      textMuted: '#55618a',
      border: 'rgba(10, 20, 51, 0.16)'
    },
    decor: {
      announcement: '⚽ ¡Vamos Colombia! Llega con estilo al partido',
      heroEyebrow: 'Edición Selección',
      heroImageUrl: null
    }
  }
]);
export function findPreset(key) {
  return THEME_PRESETS.find((t) => t.key === key) || null;
}
