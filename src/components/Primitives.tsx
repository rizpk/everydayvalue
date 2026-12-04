import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { fontSans, useThemeColors } from '../theme';
import type { TickInfo } from '../usePriceTicks';

export const Card: React.FC<{ children: React.ReactNode; style?: React.CSSProperties; onClick?: () => void }> = ({
  children,
  style,
  onClick,
}) => {
  const colors = useThemeColors();
  return (
    <motion.div
      onClick={onClick}
      whileHover={onClick ? { borderColor: colors.accent + '80' } : undefined}
      style={
        {
          background: colors.bgCard,
          border: `1px solid ${colors.border}`,
          borderRadius: 16,
          padding: 20,
          cursor: onClick ? 'pointer' : 'default',
          boxShadow: '0 1px 0 rgba(255,255,255,0.02) inset, 0 8px 24px -12px rgba(0,0,0,0.5)',
          ...style,
        } as any
      }
    >
      {children}
    </motion.div>
  );
};

export const Pill: React.FC<{ label: string; tone?: 'positive' | 'negative' | 'caution' | 'neutral' | 'coral' }> = ({
  label,
  tone = 'neutral',
}) => {
  const colors = useThemeColors();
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

export const SectionHeading: React.FC<{ title: string; subtitle?: string }> = ({ title, subtitle }) => {
  const colors = useThemeColors();
  return (
    <div style={{ marginBottom: 18 }}>
      <h2 style={{ fontSize: 22, fontWeight: 800, color: colors.textPrimary, margin: '0 0 5px', fontFamily: fontSans, letterSpacing: '-0.01em' }}>
        {title}
      </h2>
      {subtitle && <p style={{ fontSize: 14, color: colors.textSecondary, margin: 0, lineHeight: 1.5, maxWidth: 560 }}>{subtitle}</p>}
    </div>
  );
};

/** Animated number: counts from the previous value to the new one. */
export const CountUp: React.FC<{
  value: number;
  format: (n: number) => string;
  durationMs?: number;
  style?: React.CSSProperties;
}> = ({ value, format, durationMs = 600, style }) => {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);
  const firstRef = useRef(true);

  useEffect(() => {
    // First render shows the value as-is — no count-up on first load.
    if (firstRef.current) {
      firstRef.current = false;
      prevRef.current = value;
      setDisplay(value);
      return;
    }
    const from = prevRef.current;
    const to = value;
    prevRef.current = value;
    if (from === to) return;
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(from + (to - from) * eased);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, durationMs]);

  return <span style={style}>{format(display)}</span>;
};

/**
 * Price text that flashes green on a tick up / red on a tick down.
 * The flash class is toggled off and back on per tick (a short timeout
 * restarts the CSS animation) — children are NOT remounted, so a
 * CountUp inside keeps animating. With no tick it renders plain.
 * Never flashes on first load (no tick).
 */
export const FlashText: React.FC<{
  tick?: TickInfo | null;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ tick, children, style }) => {
  const [active, setActive] = useState(false);
  const lastAt = useRef<number | null>(null);

  useEffect(() => {
    if (!tick) return;
    if (lastAt.current === tick.at) return;
    lastAt.current = tick.at;
    setActive(false);
    const t = setTimeout(() => setActive(true), 30);
    return () => clearTimeout(t);
  }, [tick]);

  const className =
    active && tick ? (tick.dir === 'up' ? 'ev-flash-up' : 'ev-flash-down') : undefined;
  return (
    <span className={className} style={style}>
      {children}
    </span>
  );
};

/** Shimmering loading block (CSS animation in index.css). */
export const Skeleton: React.FC<{ width?: string | number; height?: number; style?: React.CSSProperties }> = ({
  width = '100%',
  height = 16,
  style,
}) => <div className="ev-skeleton" style={{ width, height, ...style }} />;

export const Sparkline: React.FC<{
  points: number[];
  width?: number;
  height?: number;
  positive?: boolean;
  /** Override the line color (e.g. white on a gradient banner). */
  colorOverride?: string;
}> = ({ points, width = 140, height = 44, positive = true, colorOverride }) => {
  const colors = useThemeColors();
  if (!points || points.length < 2) return <div style={{ width, height }} />;
  const max = Math.max(...points);
  const min = Math.min(...points);
  const range = max - min || 1;
  const step = width / (points.length - 1);
  const path = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${i * step},${height - ((p - min) / range) * height}`)
    .join(' ');
  const areaPath = `${path} L${width},${height} L0,${height} Z`;
  const color = colorOverride ?? (positive ? colors.accent : colors.negative);
  const gradientId = `spark-${positive ? 'up' : 'down'}-${Math.round(points[0] * 1000)}-${color.replace(/[^a-z0-9]/gi, '')}`;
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
        initial={{ pathLength: 0 } as any}
        animate={{ pathLength: 1 } as any}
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
  disabled?: boolean;
}> = ({ children, onClick, variant = 'primary', style, disabled }) => {
  const colors = useThemeColors();
  const bg = variant === 'primary' ? colors.accent : variant === 'coral' ? colors.coral : colors.bgElevated;
  const fg = variant === 'primary' ? colors.accentText : variant === 'coral' ? '#ffffff' : colors.textPrimary;
  return (
    <motion.button
      onClick={onClick}
      disabled={disabled}
      whileHover={disabled ? undefined : { scale: 1.03 }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      style={
        {
          border: variant === 'secondary' ? `1.5px solid ${colors.border}` : 'none',
          background: bg,
          color: fg,
          borderRadius: 12,
          padding: '11px 20px',
          fontSize: 14.5,
          fontWeight: 700,
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.55 : 1,
          fontFamily: fontSans,
          ...style,
        } as any
      }
    >
      {children}
    </motion.button>
  );
};

/**
 * Honest data-state banner. Shown above a view while live data loads, and
 * whenever the view is showing bundled sample data because the live feed
 * failed — so sample numbers are never passed off as real.
 */
export const DataNotice: React.FC<{
  loading?: boolean;
  sample?: boolean;
  error?: string | null;
}> = ({ loading, sample, error }) => {
  const colors = useThemeColors();
  if (loading) {
    return (
      <div style={{ marginBottom: 16 }}>
        <div
          style={{
            background: colors.bgElevated,
            border: `1px solid ${colors.border}`,
            borderRadius: 12,
            padding: '12px 16px',
            fontSize: 13.5,
            color: colors.textSecondary,
            marginBottom: 10,
          }}
        >
          Loading live prices from CoinGecko…
        </div>
        <Skeleton height={92} style={{ marginBottom: 10 }} />
        <div style={{ display: 'flex', gap: 10 }}>
          <Skeleton height={86} />
          <Skeleton height={86} />
          <Skeleton height={86} />
        </div>
      </div>
    );
  }
  if (sample) {
    return (
      <div
        style={{
          background: colors.cautionSoft,
          border: `1px solid ${colors.caution}`,
          borderRadius: 12,
          padding: '12px 16px',
          fontSize: 13.5,
          color: colors.caution,
          marginBottom: 16,
          lineHeight: 1.5,
        }}
      >
        Showing sample data — the live CoinGecko feed is unavailable right now
        {error ? ` (${error})` : ''}. These numbers are illustrative only. Check your connection and
        refresh to try again.
      </div>
    );
  }
  return null;
};

/**
 * Small note shown while the live tick feed is backed off after a
 * rate-limit response. The last live values stay on screen; this just
 * says the ticks are paused and retrying.
 */
export const FeedPausedNote: React.FC = () => {
  const colors = useThemeColors();
  return (
    <div
      style={{
        background: colors.cautionSoft,
        border: `1px solid ${colors.caution}`,
        borderRadius: 10,
        padding: '8px 12px',
        fontSize: 12.5,
        color: colors.caution,
        marginBottom: 12,
        lineHeight: 1.5,
      }}
    >
      Live price ticks paused — the feed hit its rate limit and is retrying. Showing the last live prices.
    </div>
  );
};
