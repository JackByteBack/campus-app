// Mobbin DESIGN.md tokens (gallery-white monochrome). Saans -> system sans at
// native weights. Electric blue accent is reserved for decisions/badges only.
export const colors = {
  light: {
    background: '#ffffff',
    surface: '#ffffff',
    surfaceMuted: '#f3f3f3',
    field: '#f0f0f0',
    text: '#141414',
    muted: '#707070',
    border: '#f0f0f0',
    primary: '#141414',
    onPrimary: '#ffffff',
    accent: '#0066ff',
    onAccent: '#ffffff',
    green: '#137333',
    greenSoft: '#e6f4ea',
    amber: '#8a5a00',
    amberSoft: '#fef7e0',
    red: '#d93025',
    redSoft: '#fce8e6',
    blue: '#0066ff',
    blueSoft: '#e8f0fe',
  },
  dark: {
    background: '#141414',
    surface: '#1f1f1f',
    surfaceMuted: '#2b2b2b',
    field: '#2b2b2b',
    text: '#ffffff',
    muted: '#adadad',
    border: '#2b2b2b',
    primary: '#ffffff',
    onPrimary: '#141414',
    accent: '#6aa9ff',
    onAccent: '#141414',
    green: '#81c995',
    greenSoft: '#1c3325',
    amber: '#fdd663',
    amberSoft: '#3a2d0c',
    red: '#f28b82',
    redSoft: '#3d1d1a',
    blue: '#8ab4ff',
    blueSoft: '#16293f',
  },
} as const;

export type ThemeName = keyof typeof colors;
export type ThemePalette = (typeof colors)[ThemeName];

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 16,
  md: 24,
  lg: 24,
  pill: 9999,
} as const;

export const fonts = {
  regular: 'System',
  medium: 'System',
  bold: 'System',
} as const;
