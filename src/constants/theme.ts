/**
 * Native-prop colour values — the one sanctioned place for literal colours, used by
 * surfaces Uniwind cannot style (NativeTabs, glass, status bar). These are THE ARCHIVE'S
 * values from design/DESIGN.md: ink, paper, graphite, ash, hairline. Never introduce a
 * hue here; the only colour in this app lives inside the photographs.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  dark: {
    text: '#F6F6F5',
    background: '#0A0908',
    backgroundElement: '#232326',
    backgroundSelected: '#2E2E32',
    textSecondary: '#9A9A9E',
  },
  light: {
    text: '#F6F6F5',
    background: '#0A0908',
    backgroundElement: '#232326',
    backgroundSelected: '#2E2E32',
    textSecondary: '#9A9A9E',
  },
} as const;

/** The raw palette, for native props that take a real colour value. */
export const Archive = {
  ink: '#0A0908',
  paper: '#F6F6F5',
  graphite: '#232326',
  ash: '#9A9A9E',
  hairline: 'rgba(255,255,255,0.10)',
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
