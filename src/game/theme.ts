import type { FontVariant } from 'react-native';

/** "Midnight Circuit Arcade" palette. */
export const colors = {
  bg: '#070B14',
  surface: '#10172A',
  surfaceAlt: '#0B1120',
  border: '#1E2A4A',
  text: '#F8FAFC',
  textDim: '#94A3B8',
  accent: '#38BDF8',
  accentDeep: '#0EA5E9',
  amber: '#F59E0B',
  hp1: '#22D3EE',
  hp2: '#A78BFA',
  hp3: '#FB7185',
  hp4: '#FBBF24',
  success: '#34D399',
  danger: '#F43F5E',
} as const;

/** Same palette as 0xAARRGGBB integers, ready for Skia paints inside worklets. */
export const rgba = {
  bg: 0xff070b14,
  surface: 0xff10172a,
  border: 0xff1e2a4a,
  text: 0xfff8fafc,
  textDim: 0xff94a3b8,
  accent: 0xff38bdf8,
  accentDeep: 0xff0ea5e9,
  amber: 0xfff59e0b,
  hp1: 0xff22d3ee,
  hp2: 0xffa78bfa,
  hp3: 0xfffb7185,
  hp4: 0xfffbbf24,
  success: 0xff34d399,
  danger: 0xfff43f5e,
  white: 0xffffffff,
  black: 0xff000000,
} as const;

export const radius = { xs: 6, sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** Apply to any numeric text so digits never shift horizontally while counting. */
export const tabular: { fontVariant: FontVariant[] } = { fontVariant: ['tabular-nums'] };

export const fontFamilyDisplay = 'sans-serif-black';

export function hpHex(hp: number): string {
  return hp >= 4 ? colors.hp4 : hp === 3 ? colors.hp3 : hp === 2 ? colors.hp2 : colors.hp1;
}

export function hpRgba(hp: number): number {
  'worklet';
  return hp >= 4 ? rgba.hp4 : hp === 3 ? rgba.hp3 : hp === 2 ? rgba.hp2 : rgba.hp1;
}

/** 1234 -> "1,234" without relying on Intl. */
export function formatScore(n: number): string {
  const v = Math.max(0, Math.floor(n));
  return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export const pad2 = (n: number): string => (n < 10 ? `0${n}` : String(n));
