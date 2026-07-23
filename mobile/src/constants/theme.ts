import { Platform } from 'react-native';

export const palette = {
  console: '#071918',
  raised: '#0D2A29',
  line: '#264543',
  paper: '#F2E6CC',
  paperBright: '#FAF1DC',
  ink: '#17211F',
  muted: '#8EA6A1',
  signal: '#22B8CB',
  amber: '#D4942F',
  success: '#2F7D61',
  failure: '#B94A43',
  white: '#FFFFFF',
} as const;

export const fonts = {
  display: Platform.select({ ios: 'Arial Narrow', android: 'sans-serif-condensed', default: 'system-ui' }),
  body: Platform.select({ ios: 'System', android: 'sans-serif', default: 'system-ui' }),
  mono: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

// Compatibility exports retained for the generated Expo reference components.
export const Colors = {
  light: { text: palette.ink, background: palette.paper, backgroundElement: palette.paperBright, backgroundSelected: '#E3D4B5', textSecondary: '#5F6D69' },
  dark: { text: palette.paperBright, background: palette.console, backgroundElement: palette.raised, backgroundSelected: palette.line, textSecondary: palette.muted },
} as const;
export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;
export const Fonts = fonts;
export const Spacing = { half: 2, one: 4, two: 8, three: 16, four: 24, five: 32, six: 64 } as const;
export const MaxContentWidth = 800;
