import React from 'react';
import { motion } from 'framer-motion';
import { colors, fontSans } from '../theme';

export const Card: React.FC<{ children: React.ReactNode; style?: React.CSSProperties; onClick?: () => void }> = ({
  children,
  style,
  onClick,
}) => (
  <motion.div
    onClick={onClick}
    whileHover={onClick ? { borderColor: colors.accent + '80' } : undefined}
    style={{
      background: colors.bgCard,
      border: `1px solid ${colors.border}`,
      borderRadius: 16,
      padding: 20,
      cursor: onClick ? 'pointer' : 'default',
      boxShadow: '0 1px 0 rgba(255,255,255,0.02) inset, 0 8px 24px -12px rgba(0,0,0,0.5)',
      ...style,
    }}
  >
    {children}
  </motion.div>
);

export const Pill: React.FC<{ label: string; tone?: 'positive' | 'negative' | 'caution' | 'neutral' | 'coral' }> = ({
  label,
  tone = 'neutral',
}) => {
  const toneColors: Record<string, { bg: string; fg: string }> = {
    positive: { bg: colors.positiveSoft, fg: colors.positive },
    negative: { bg: colors.negativeSoft, fg: colors.negative },
    caution: { bg: colors.cautionSoft, fg: colors.caution },
    coral: { bg: colors.coralSoft, fg: colors.coral },
    neutral: { bg: colors.bgSoft, fg: colors.textSecondary },
  };
  const c = toneColors[tone];
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '4px 12px',
        borderRadius: 20,
        fontSize: 12.5,
        fontWeight: 700,
        background: c.bg,
        color: c.fg,
      }}
    >
      {label}
    </span>
  );
};

export const SectionHeading: React.FC<{ title: string; subtitle?: string }> = ({ title, subtitle }) => (
  <div style={{ marginBottom: 18 }}>
    <h2 style={{ fontSize: 22, fontWeight: 800, color: colors.textPrimary, margin: '0 0 5px', fontFamily: fontSans, letterSpacing: '-0.01em' }}>
      {title}
    </h2>
    {subtitle && <p style={{ fontSize: 14, color: colors.textSecondary, margin: 0, lineHeight: 1.5, maxWidth: 560 }}>{subtitle}</p>}
  </div>
);

export const Sparkline: React.FC<{ points: number[]; width?: number; height?: number; positive?: boolean }> = ({
  points,
  width = 140,
  height = 44,
  positive = true,
}) => {
  const max = Math.max(...points);
  const min = Math.min(...points);
  const range = max - min || 1;
  const step = width / (points.length - 1);
  const path = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${i * step},${height - ((p - min) / range) * height}`)
    .join(' ');
  const areaPath = `${path} L${width},${height} L0,${height} Z`;
  const color = positive ? colors.accent : colors.negative;
  const gradientId = `spark-${positive ? 'up' : 'down'}-${Math.round(points[0] * 1000)}`;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <motion.path
        d={areaPath}
        fill={`url(#${gradientId})`}
        stroke="none"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.3 }}
      />
      <motion.path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      />
    </svg>
  );
};

export const Button: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'coral';
  style?: React.CSSProperties;
}> = ({ children, onClick, variant = 'primary', style }) => {
  const bg = variant === 'primary' ? colors.accent : variant === 'coral' ? colors.coral : colors.bgElevated;
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      style={{
        border: variant === 'secondary' ? `1.5px solid ${colors.border}` : 'none',
        background: bg,
        color: variant === 'secondary' ? colors.textPrimary : '#0a0e12',
        borderRadius: 12,
        padding: '11px 20px',
        fontSize: 14.5,
        fontWeight: 700,
        cursor: 'pointer',
        fontFamily: fontSans,
        ...style,
      }}
    >
      {children}
    </motion.button>
  );
};
