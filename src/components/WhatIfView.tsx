import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getTokens, computeWhatIf } from '../mockData';
import { colors, fontSans, fontSerif, formatUsd } from '../theme';
import { Card, Pill, SectionHeading } from './Primitives';

const AMOUNT_PRESETS = [25, 100, 500, 1000];
const PERIOD_PRESETS: { label: string; months: number }[] = [
  { label: '1 month ago', months: 1 },
  { label: '6 months ago', months: 6 },
  { label: '1 year ago', months: 12 },
  { label: '3 years ago', months: 36 },
];

export const WhatIfView: React.FC = () => {
  const tokens = useMemo(() => getTokens(), []);
  const [selectedId, setSelectedId] = useState(tokens[0].id);
  const [amount, setAmount] = useState(100);
  const [months, setMonths] = useState(12);

  const result = useMemo(() => computeWhatIf(selectedId, amount, months), [selectedId, amount, months]);
  const isGain = (result?.gainPct ?? 0) >= 0;
  const heroBg = isGain ? colors.accent : colors.coral;

  return (
    <div>
      <SectionHeading
        title="What if I'd bought this earlier?"
        subtitle="Pick a token, an amount, and a time in the past — see honestly what it would be worth today. Gains and losses both, no cherry-picking."
      />

      <Card style={{ marginBottom: 24, overflow: 'hidden', padding: 0 }}>
        <div style={{ padding: '22px 24px 0' }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
            {tokens.map((t) => (
              <motion.button
                key={t.id}
                onClick={() => setSelectedId(t.id)}
                whileTap={{ scale: 0.95 }}
                style={{
                  border: `2px solid ${selectedId === t.id ? colors.accent : colors.border}`,
                  background: selectedId === t.id ? colors.accentSoft : colors.bgElevated,
                  color: selectedId === t.id ? colors.accent : colors.textPrimary,
                  borderRadius: 12,
                  padding: '9px 16px',
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontFamily: fontSans,
                }}
              >
                {t.symbol}
              </motion.button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20, marginBottom: 20 }}>
            <div>
              <div style={labelStyle}>If you'd invested</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {AMOUNT_PRESETS.map((a) => (
                  <motion.button
                    key={a}
                    onClick={() => setAmount(a)}
                    whileTap={{ scale: 0.95 }}
                    style={{
                      border: `2px solid ${amount === a ? colors.coral : colors.border}`,
                      background: amount === a ? colors.coralSoft : colors.bgElevated,
                      color: amount === a ? colors.coral : colors.textPrimary,
                      borderRadius: 12,
                      padding: '9px 14px',
                      fontSize: 13.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontFamily: fontSans,
                    }}
                  >
                    ${a}
                  </motion.button>
                ))}
              </div>
            </div>
            <div>
              <div style={labelStyle}>How long ago</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {PERIOD_PRESETS.map((p) => (
                  <motion.button
                    key={p.months}
                    onClick={() => setMonths(p.months)}
                    whileTap={{ scale: 0.95 }}
                    style={{
                      border: `2px solid ${months === p.months ? colors.accent : colors.border}`,
                      background: months === p.months ? colors.accentSoft : colors.bgElevated,
                      color: months === p.months ? colors.accent : colors.textPrimary,
                      borderRadius: 12,
                      padding: '9px 14px',
                      fontSize: 13.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontFamily: fontSans,
                    }}
                  >
                    {p.label}
                  </motion.button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {result && (
            <motion.div
              key={`${selectedId}-${amount}-${months}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              style={{ background: heroBg, padding: '28px 24px 30px' }}
            >
              <div style={{ fontFamily: fontSerif, fontSize: 23, lineHeight: 1.4, color: '#ffffff', maxWidth: 640 }}>
                Your ${amount} would be worth{' '}
                <motion.strong
                  key={result.valueNow.toFixed(0)}
                  initial={{ scale: 1.15 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                  style={{ display: 'inline-block' }}
                >
                  {formatUsd(result.valueNow)}
                </motion.strong>{' '}
                today — {isGain ? 'a gain of' : 'a loss of'} {Math.abs(result.gainPct).toFixed(1)}%.
              </div>
              <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.88)', marginTop: 14, fontWeight: 600 }}>
                Bought at {formatUsd(result.priceAtBuy)} per coin, worth {formatUsd(result.priceNow)} now.
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>

      <Card style={{ background: colors.bgElevated }}>
        <div style={{ fontSize: 13, color: colors.textSecondary, lineHeight: 1.6 }}>
          <strong style={{ color: colors.textPrimary }}>Shown honestly.</strong> This includes real losses, not just
          success stories — crypto prices move both ways, often sharply. Past performance never predicts what
          happens next.
        </div>
      </Card>
    </div>
  );
};

const labelStyle: React.CSSProperties = {
  fontSize: 12.5,
  color: colors.textMuted,
  marginBottom: 8,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.03em',
};
