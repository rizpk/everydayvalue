import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { getTokens, getVolatilityRating } from '../mockData';
import { colors, fontSans } from '../theme';
import { Card, Pill, SectionHeading } from './Primitives';

const tierMeta: Record<string, { color: string; label: string; fill: number }> = {
  calm: { color: colors.accent, label: 'Calm', fill: 20 },
  moderate: { color: colors.caution, label: 'Moderate', fill: 45 },
  wild: { color: colors.coral, label: 'Wild', fill: 72 },
  extreme: { color: colors.negative, label: 'Extreme', fill: 95 },
};

export const VolatilityView: React.FC = () => {
  const tokens = useMemo(() => getTokens(), []);

  return (
    <div>
      <SectionHeading
        title="How wild is the ride?"
        subtitle="Instead of a scary-looking volatility number, here's what each token's typical week actually feels like — compared to something familiar."
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {tokens.map((t, i) => {
          const rating = getVolatilityRating(t.id);
          if (!rating) return null;
          const meta = tierMeta[rating.tier];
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
