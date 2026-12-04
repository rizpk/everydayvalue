import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatRelatableAmount, type TokenInfo } from '../mockData';
import { useTokens } from '../useTokens';
import { applyTicks, getTick, usePriceTicks } from '../usePriceTicks';
import { CoinSearch } from './CoinSearch';
import { fontSans, fontSerif, formatPct, formatUsd, useThemeColors } from '../theme';
import { Card, CountUp, DataNotice, FeedPausedNote, FlashText, Pill, SectionHeading, Sparkline } from './Primitives';

const AMOUNT_PRESETS = [10, 50, 100, 500];

export const HomeView: React.FC = () => {
  const colors = useThemeColors();
  const { tokens, loading, sample } = useTokens();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [amount, setAmount] = useState(50);
  const [extraTokens, setExtraTokens] = useState<TokenInfo[]>([]);

  const baseTokens = useMemo(() => {
    if (!tokens) return null;
    const seen = new Set(tokens.map((t) => t.id));
    const extra = extraTokens.filter((t) => !seen.has(t.id));
    return [...tokens, ...extra];
  }, [tokens, extraTokens]);

  const tickIds = useMemo(() => (baseTokens ?? []).map((t) => t.id), [baseTokens]);
  const seedSpark = useMemo(() => {
    const s: Record<string, number[]> = {};
    (baseTokens ?? []).forEach((t) => {
      if (t.sparkline.length > 0) s[t.id] = t.sparkline;
    });
    return s;
  }, [baseTokens]);
  const ticks = usePriceTicks(tickIds, seedSpark);

  const displayTokens = useMemo(
    () => (baseTokens ? applyTicks(baseTokens, ticks) : null),
    [baseTokens, ticks],
  );

  if (loading || !displayTokens) {
    return (
      <div>
        <SectionHeading
          title="What does today's move mean for you?"
          subtitle="Pick a token and an amount you'd actually spend — see what the last day's price change really means in plain terms."
        />
        <DataNotice loading />
      </div>
    );
  }

  const token = displayTokens.find((t) => t.id === selectedId) ?? displayTokens[0];
  const tokenTick = getTick(ticks, token.id);

  const unitsThen = amount / (token.priceUsd / (1 + token.change24h / 100));
  const unitsNow = amount / token.priceUsd;
  const unitsDiffPct = ((unitsNow - unitsThen) / unitsThen) * 100;
  const isMore = unitsDiffPct >= 0;

  const pickExtra = (t: TokenInfo) => {
    setExtraTokens((prev) => (prev.some((x) => x.id === t.id) ? prev : [...prev, t]));
    setSelectedId(t.id);
  };

  return (
    <div>
      <SectionHeading
        title="What does today's move mean for you?"
        subtitle="Pick a token and an amount you'd actually spend — see what the last day's price change really means in plain terms."
      />
      <DataNotice sample={sample} />
      {ticks.feedPaused && <FeedPausedNote />}

      <CoinSearch onSelect={pickExtra} />

      <Card style={{ marginBottom: 24, overflow: 'hidden', padding: 0 }}>
        <div style={{ padding: '22px 24px 0' }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
            {displayTokens.map((t) => (
              <motion.button
                key={t.id}
                onClick={() => setSelectedId(t.id)}
                whileTap={{ scale: 0.95 }}
                style={{
                  border: `2px solid ${token.id === t.id ? colors.accent : colors.border}`,
                  background: token.id === t.id ? colors.accentSoft : colors.bgCard,
                  color: token.id === t.id ? colors.accentBold : colors.textPrimary,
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
            key={`${token.id}-${amount}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            style={{
              background: colors.banner,
              padding: '28px 24px 30px',
            }}
          >
            <div
              style={{
                fontFamily: fontSerif,
                fontSize: 24,
                lineHeight: 1.35,
                color: colors.bannerText,
                maxWidth: 640,
              }}
            >
              Your ${amount} would buy{' '}
              <motion.strong
                key={unitsDiffPct.toFixed(1)}
                initial={{ scale: 1.15 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                className="ev-shimmer-text"
                style={{ display: 'inline-block' }}
              >
                {Math.abs(unitsDiffPct).toFixed(1)}% {isMore ? 'more' : 'less'}
              </motion.strong>{' '}
              {token.name} today than it would have yesterday.
            </div>
            <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.88)', marginTop: 14, fontWeight: 600 }}>
              {token.symbol} is {formatPct(token.change24h)} over the last 24 hours — currently{' '}
              <FlashText tick={tokenTick}>
                <CountUp value={token.priceUsd} format={formatUsd} />
              </FlashText>{' '}
              per coin.
            </div>
          </motion.div>
        </AnimatePresence>
      </Card>

      <SectionHeading title="Top coins" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 }}>
        {displayTokens.map((t, i) => {
          const tick = getTick(ticks, t.id);
          const selected = token.id === t.id;
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.04 }}
              whileHover={{ y: -3 }}
            >
              <Card
                onClick={() => {
                  setSelectedId(t.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                style={{
                  padding: 18,
                  border: selected ? `2px solid ${colors.accent}` : undefined,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 16, color: colors.textPrimary }}>{t.symbol}</div>
                    <div style={{ fontSize: 12, color: colors.textMuted }}>{t.name}</div>
                  </div>
                  {t.marketCapRank && t.marketCapRank > 100 && <Pill label="Long-tail" tone="coral" />}
                </div>
                <Sparkline points={t.sparkline} positive={t.change24h >= 0} />
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12 }}>
                  <span style={{ fontSize: 15, fontWeight: 700, color: colors.textPrimary }}>
                    <FlashText tick={tick}>
                      <CountUp value={t.priceUsd} format={formatUsd} />
                    </FlashText>
                  </span>
                  <span style={{ fontSize: 13.5, fontWeight: 700, color: t.change24h >= 0 ? colors.positive : colors.negative }}>
                    {formatPct(t.change24h)}
                  </span>
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
