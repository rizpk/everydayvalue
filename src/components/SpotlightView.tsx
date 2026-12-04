import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { getLongTailSpotlight } from '../mockData';
import { colors, fontSans, fontSerif, formatPct, formatUsd } from '../theme';
import { Card, Pill, SectionHeading, Sparkline } from './Primitives';

export const SpotlightView: React.FC = () => {
  const spotlight = useMemo(() => getLongTailSpotlight(), []);
  const { token, reason, category } = spotlight;
  const isUp = token.change24h >= 0;

  return (
    <div>
      <SectionHeading
        title="Today's long-tail spotlight"
        subtitle="A token outside the top 100 that moved a lot today, explained honestly — never a signal to buy."
      />

      <Card style={{ padding: 0, overflow: 'hidden', marginBottom: 20 }}>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          style={{ padding: '26px 24px', background: isUp ? colors.accentSoft : colors.coralSoft }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                <span style={{ fontWeight: 800, fontSize: 20, color: colors.textPrimary }}>{token.symbol}</span>
                <Pill label={category} tone="coral" />
                {token.marketCapRank && <Pill label={`Rank #${token.marketCapRank.toLocaleString()}`} tone="neutral" />}
              </div>
              <div style={{ fontSize: 13, color: colors.textMuted }}>{token.name}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: colors.textPrimary }}>{formatUsd(token.priceUsd)}</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: isUp ? colors.accent : colors.coral }}>
                {formatPct(token.change24h)} today
              </div>
            </div>
          </div>
          <div style={{ marginTop: 14 }}>
            <Sparkline points={token.sparkline} positive={isUp} width={260} height={56} />
          </div>
        </motion.div>

        <div style={{ padding: '22px 24px' }}>
          <div style={{ fontSize: 12.5, color: colors.textMuted, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: 10 }}>
            Why it moved
          </div>
          <div style={{ fontFamily: fontSerif, fontSize: 17, lineHeight: 1.6, color: colors.textPrimary }}>
            {reason}
          </div>
        </div>
      </Card>

      <Card style={{ background: colors.bgElevated }}>
        <div style={{ fontSize: 13, color: colors.textSecondary, lineHeight: 1.6 }}>
          <strong style={{ color: colors.textPrimary }}>This isn't a tip.</strong> Long-tail tokens are thinly
          traded, so even small amounts of buying or selling move their price a lot. This spotlight exists to
          explain what happened — never to suggest you should act on it. It changes daily.
        </div>
      </Card>
    </div>
  );
};
