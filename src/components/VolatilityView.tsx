import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { getVolatilityRating, type TokenInfo, type VolatilityRating } from '../mockData';
import { getVolatilityRatingLive } from '../liveData';
import { useTokens } from '../useTokens';
import { CoinSearch } from './CoinSearch';
import { useThemeColors } from '../theme';
import { Card, DataNotice, Pill, SectionHeading } from './Primitives';

export const VolatilityView: React.FC = () => {
  const colors = useThemeColors();
  const { tokens, loading: tokensLoading, sample: tokensSample } = useTokens();
  const [ratings, setRatings] = useState<Record<string, VolatilityRating>>({});
  const [loading, setLoading] = useState(true);
  const [liveTotal, setLiveTotal] = useState(0);
  const [extraTokens, setExtraTokens] = useState<TokenInfo[]>([]);

  const tierMeta = (tier: VolatilityRating['tier']) => {
    const map: Record<string, { color: string; label: string; fill: number }> = {
      calm: { color: colors.accent, label: 'Calm', fill: 20 },
      moderate: { color: colors.caution, label: 'Moderate', fill: 45 },
      wild: { color: colors.coral, label: 'Wild', fill: 72 },
      extreme: { color: colors.negative, label: 'Extreme', fill: 95 },
    };
    return map[tier];
  };

  const allTokens = useMemo(() => {
    if (!tokens) return null;
    const seen = new Set(tokens.map((t) => t.id));
    return [...tokens, ...extraTokens.filter((t) => !seen.has(t.id))];
  }, [tokens, extraTokens]);

  useEffect(() => {
    if (!allTokens) return;
    let alive = true;
    setLoading(true);
    // Live volatility comes from each token's real 30-day daily prices.
    const missing = allTokens.filter((t) => !ratings[t.id]);
    if (missing.length === 0) {
      setLoading(false);
      return;
    }
    Promise.all(missing.map((t) => getVolatilityRatingLive(t.id).catch(() => null))).then((results) => {
      if (!alive) return;
      const next: Record<string, VolatilityRating> = {};
      let newLive = 0;
      missing.forEach((t, i) => {
        const live = results[i];
        if (live) {
          next[t.id] = live;
          newLive += 1;
        } else {
          const mock = getVolatilityRating(t.id);
          if (mock) next[t.id] = mock;
        }
      });
      setRatings((prev) => ({ ...prev, ...next }));
      setLiveTotal((prev) => prev + newLive);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allTokens]);

  if (tokensLoading || !allTokens) {
    return (
      <div>
        <SectionHeading
          title="How wild is the ride?"
          subtitle="Instead of a scary-looking volatility number, here's what each token's typical week actually feels like — compared to something familiar."
        />
        <DataNotice loading />
      </div>
    );
  }

  const pickExtra = (t: TokenInfo) => {
    setExtraTokens((prev) => (prev.some((x) => x.id === t.id) ? prev : [...prev, t]));
  };

  return (
    <div>
      <SectionHeading
        title="How wild is the ride?"
        subtitle="Instead of a scary-looking volatility number, here's what each token's typical week actually feels like — compared to something familiar."
      />
      <DataNotice loading={loading} sample={tokensSample || (!loading && liveTotal === 0)} />

      <CoinSearch onSelect={pickExtra} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {allTokens.map((t, i) => {
          const rating = ratings[t.id];
          if (!rating) return null;
          const meta = tierMeta(rating.tier);
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.05 }}
            >
              <Card>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                      <span style={{ fontWeight: 800, fontSize: 16, color: colors.textPrimary }}>{t.symbol}</span>
                      <span style={{ fontSize: 12, color: colors.textMuted }}>{t.name}</span>
                      <Pill label={meta.label} tone={rating.tier === 'calm' ? 'positive' : rating.tier === 'moderate' ? 'caution' : 'negative'} />
                    </div>
                    <div style={{ fontSize: 14, color: colors.textSecondary, lineHeight: 1.5 }}>
                      {t.symbol} typically {rating.comparisonLabel}.
                    </div>
                  </div>
                  <div style={{ minWidth: 160, flexShrink: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: colors.textMuted, marginBottom: 4 }}>
                      <span>Calm</span>
                      <span>Extreme</span>
                    </div>
                    <div style={{ height: 8, background: colors.bgSoft, borderRadius: 4, overflow: 'hidden' }}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${meta.fill}%` }}
                        transition={{ duration: 0.7, ease: 'easeOut' }}
                        style={{ height: '100%', background: meta.color, borderRadius: 4 }}
                      />
                    </div>
                    <div style={{ fontSize: 11.5, color: colors.textMuted, marginTop: 6, textAlign: 'right' }}>
                      ~{rating.weeklySwingPct.toFixed(0)}% typical weekly swing
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>

      <Card style={{ marginTop: 16, background: colors.bgElevated }}>
        <div style={{ fontSize: 13, color: colors.textSecondary, lineHeight: 1.6 }}>
          <strong style={{ color: colors.textPrimary }}>Why this matters.</strong> A token that swings 40% in a
          typical week isn't automatically bad — but it means a dip or a spike that would alarm you in a
          blue-chip stock is just an ordinary Tuesday here. Size any position accordingly.
        </div>
      </Card>
    </div>
  );
};
