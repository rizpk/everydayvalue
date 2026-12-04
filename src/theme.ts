/*
 * Shared design tokens for EverydayValue.
 */

export const colors = {
  bg: '#0a0e12',
  bgCard: '#131a20',
  bgSoft: '#1a2229',
  bgElevated: '#182028',
  border: '#232c34',
  borderSoft: '#1c252c',
  textPrimary: '#f3f5f2',
  textSecondary: '#aab3ac',
  textMuted: '#707b76',
  accent: '#2dd4b8',
  accentBold: '#1fb89d',
  accentSoft: 'rgba(45, 212, 184, 0.14)',
  coral: '#ff8a5c',
  coralSoft: 'rgba(255, 138, 92, 0.14)',
  caution: '#e6b85c',
  cautionSoft: 'rgba(230, 184, 92, 0.14)',
  negative: '#ff6b5e',
  negativeSoft: 'rgba(255, 107, 94, 0.14)',
  positive: '#2dd4b8',
  positiveSoft: 'rgba(45, 212, 184, 0.14)',
};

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
