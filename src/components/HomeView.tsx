import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getTokens, formatRelatableAmount } from '../mockData';
import { colors, fontSans, fontSerif, formatPct, formatUsd } from '../theme';
import { Card, Pill, SectionHeading, Sparkline } from './Primitives';

const AMOUNT_PRESETS = [10, 50, 100, 500];

export const HomeView: React.FC = () => {
  const tokens = useMemo(() => getTokens(), []);
  const [selectedId, setSelectedId] = useState(tokens[0].id);
  const [amount, setAmount] = useState(50);
  const token = tokens.find((t) => t.id === selectedId) ?? tokens[0];

  const unitsThen = amount / (token.priceUsd / (1 + token.change24h / 100));
  const unitsNow = amount / token.priceUsd;
  const unitsDiffPct = ((unitsNow - unitsThen) / unitsThen) * 100;
  const isMore = unitsDiffPct >= 0;
  const heroBg = isMore ? colors.accent : colors.coral;

  return (
    <div>
      <SectionHeading
        title="What does today's move mean for you?"
        subtitle="Pick a token and an amount you'd actually spend — see what the last day's price change really means in plain terms."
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
                  background: selectedId === t.id ? colors.accentSoft : colors.bgCard,
                  color: selectedId === t.id ? colors.accentBold : colors.textPrimary,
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

          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 12.5, color: colors.textMuted, marginBottom: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
              If you were about to spend
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {AMOUNT_PRESETS.map((a) => (
                <motion.button
                  key={a}
                  onClick={() => setAmount(a)}
                  whileTap={{ scale: 0.95 }}
                  style={{
                    border: `2px solid ${amount === a ? colors.coral : colors.border}`,
                    background: amount === a ? colors.coralSoft : colors.bgCard,
                    color: amount === a ? colors.coral : colors.textPrimary,
                    borderRadius: 12,
                    padding: '9px 16px',
                    fontSize: 14,
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontFamily: fontSans,
                  }}
                >
                  ${a}
                </motion.button>
              ))}
            </div>
            <div style={{ fontSize: 12.5, color: colors.textMuted, marginTop: 8 }}>
              That's about {formatRelatableAmount(amount)}.
            </div>
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={`${selectedId}-${amount}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            style={{
              background: heroBg,
              padding: '28px 24px 30px',
            }}
          >
            <div
              style={{
                fontFamily: fontSerif,
                fontSize: 24,
                lineHeight: 1.35,
                color: '#ffffff',
                maxWidth: 640,
              }}
            >
              Your ${amount} would buy{' '}
              <motion.strong
                key={unitsDiffPct.toFixed(1)}
                initial={{ scale: 1.15 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                style={{ display: 'inline-block' }}
              >
                {Math.abs(unitsDiffPct).toFixed(1)}% {isMore ? 'more' : 'less'}
              </motion.strong>{' '}
              {token.name} today than it would have yesterday.
            </div>
            <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.88)', marginTop: 14, fontWeight: 600 }}>
              {token.symbol} is {formatPct(token.change24h)} over the last 24 hours — currently {formatUsd(token.priceUsd)} per coin.
            </div>
          </motion.div>
        </AnimatePresence>
      </Card>

      <SectionHeading title="At a glance" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 }}>
        {tokens.map((t, i) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i * 0.04 }}
            whileHover={{ y: -3 }}
          >
            <Card style={{ padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 16, color: colors.textPrimary }}>{t.symbol}</div>
                  <div style={{ fontSize: 12, color: colors.textMuted }}>{t.name}</div>
                </div>
                {t.marketCapRank && t.marketCapRank > 100 && <Pill label="Long-tail" tone="coral" />}
              </div>
              <Sparkline points={t.sparkline} positive={t.change24h >= 0} />
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12 }}>
                <span style={{ fontSize: 15, fontWeight: 700, color: colors.textPrimary }}>{formatUsd(t.priceUsd)}</span>
                <span style={{ fontSize: 13.5, fontWeight: 700, color: t.change24h >= 0 ? colors.positive : colors.negative }}>
                  {formatPct(t.change24h)}
                </span>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
};
