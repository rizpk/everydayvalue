/*
 * Shared design tokens for EverydayValue.
 *
 * Three themes, switchable in the app header and persisted in
 * localStorage ('ev_theme'). The KEY RULE: in every theme the big
 * plain-language banner takes that theme's banner color/gradient —
 * Purple Pink, Teal or Sunset — and buttons / accents / the active tab
 * follow the same theme. The dark surfaces stay the same in all themes.
 */

import { createContext, useContext } from 'react';

export type ThemeId = 'purple-pink' | 'teal' | 'sunset';

export interface ThemePalette {
  bg: string;
  bgCard: string;
  bgSoft: string;
  bgElevated: string;
  border: string;
  borderSoft: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentBold: string;
  accentSoft: string;
  /** Text color on a filled accent surface (e.g. primary buttons). */
  accentText: string;
  coral: string;
  coralSoft: string;
  caution: string;
  cautionSoft: string;
  negative: string;
  negativeSoft: string;
  positive: string;
  positiveSoft: string;
  /** CSS background for the big plain-language banner. Matches the theme. */
  banner: string;
  bannerText: string;
}

const dark: Pick<
  ThemePalette,
  | 'bg'
  | 'bgCard'
  | 'bgSoft'
  | 'bgElevated'
  | 'border'
  | 'borderSoft'
  | 'textPrimary'
  | 'textSecondary'
  | 'textMuted'
  | 'coral'
  | 'coralSoft'
  | 'caution'
  | 'cautionSoft'
  | 'negative'
  | 'negativeSoft'
> = {
  bg: '#0a0e12',
  bgCard: '#131a20',
  bgSoft: '#1a2229',
  bgElevated: '#182028',
  border: '#232c34',
  borderSoft: '#1c252c',
  textPrimary: '#f3f5f2',
  textSecondary: '#aab3ac',
  textMuted: '#707b76',
  coral: '#ff8a5c',
  coralSoft: 'rgba(255, 138, 92, 0.14)',
  caution: '#e6b85c',
  cautionSoft: 'rgba(230, 184, 92, 0.14)',
  negative: '#ff6b5e',
  negativeSoft: 'rgba(255, 107, 94, 0.14)',
};

export type ThemeDef = ThemePalette & { label: string; swatch: string };

export const THEMES: Record<ThemeId, ThemeDef> = {
  'purple-pink': {
    ...dark,
    accent: '#d946ef',
    accentBold: '#e879f9',
    accentSoft: 'rgba(217, 70, 239, 0.16)',
    accentText: '#ffffff',
    positive: '#e879f9',
    positiveSoft: 'rgba(232, 121, 249, 0.14)',
    banner: 'linear-gradient(120deg, #7c3aed, #9333ea 35%, #c026d3 65%, #ec4899)',
    bannerText: '#ffffff',
    label: 'Purple Pink',
    swatch: 'linear-gradient(135deg, #7c3aed, #ec4899)',
  },
  teal: {
    ...dark,
    accent: '#2dd4b8',
    accentBold: '#1fb89d',
    accentSoft: 'rgba(45, 212, 184, 0.14)',
    accentText: '#0a0e12',
    positive: '#2dd4b8',
    positiveSoft: 'rgba(45, 212, 184, 0.14)',
    banner: 'linear-gradient(120deg, #0d9488, #2dd4b8)',
    bannerText: '#ffffff',
    label: 'Teal',
    swatch: 'linear-gradient(135deg, #0d9488, #2dd4b8)',
  },
  sunset: {
    ...dark,
    accent: '#fb923c',
    accentBold: '#fdba74',
    accentSoft: 'rgba(251, 146, 60, 0.16)',
    accentText: '#2a1503',
    positive: '#fdba74',
    positiveSoft: 'rgba(253, 186, 116, 0.14)',
    banner: 'linear-gradient(120deg, #f59e0b, #f97316 55%, #ea580c)',
    bannerText: '#ffffff',
    label: 'Sunset',
    swatch: 'linear-gradient(135deg, #f59e0b, #ea580c)',
  },
};

export const THEME_ORDER: ThemeId[] = ['purple-pink', 'teal', 'sunset'];

export const DEFAULT_THEME: ThemeId = 'purple-pink';

export const LS_THEME = 'ev_theme';

export function loadTheme(): ThemeId {
  try {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem(LS_THEME) : null;
    if (saved === 'purple-pink' || saved === 'teal' || saved === 'sunset') return saved;
  } catch {
    /* ignore */
  }
  return DEFAULT_THEME;
}

export function saveTheme(id: ThemeId): void {
  try {
    window.localStorage.setItem(LS_THEME, id);
  } catch {
    /* ignore */
  }
}

export interface ThemeCtx {
  theme: ThemeId;
  setTheme: (t: ThemeId) => void;
  colors: ThemePalette;
}

export const ThemeContext = createContext<ThemeCtx>({
  theme: DEFAULT_THEME,
  setTheme: () => {},
  colors: THEMES[DEFAULT_THEME],
});

export function useTheme(): ThemeCtx {
  return useContext(ThemeContext);
}

/** The active theme's palette — call at the top of any component that paints. */
export function useThemeColors(): ThemePalette {
  return useTheme().colors;
}

/** Backwards-compatible export: the Teal palette (the original default). */
export const colors: ThemePalette = THEMES.teal;

export const fontSans =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
export const fontSerif =
  'Georgia, "Iowan Old Style", "Times New Roman", serif';

export function formatUsd(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs < 1) return `${sign}$${abs.toFixed(4)}`;
  return `${sign}$${abs.toLocaleString(undefined, { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`;
}

export function formatPrice(n: number): string {
  if (n < 0.01) return '$' + n.toFixed(6);
  if (n < 1) return '$' + n.toFixed(4);
  return '$' + n.toLocaleString(undefined, { maximumFractionDigits: 2, minimumFractionDigits: 2 });
}

export function formatPct(n: number): string {
  const sign = n > 0 ? '+' : '';
  return `${sign}${n.toFixed(1)}%`;
}
