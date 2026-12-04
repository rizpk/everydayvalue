import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { getLongTailSpotlight, type LongTailSpotlight } from '../mockData';
import { getLongTailSpotlightLive } from '../liveData';
import { fontSans, fontSerif, formatPct, formatUsd, useThemeColors } from '../theme';
import { Card, DataNotice, Pill, SectionHeading, Sparkline } from './Primitives';

export const SpotlightView: React.FC = () => {
  const colors = useThemeColors();
  const [spotlight, setSpotlight] = useState<LongTailSpotlight | null>(null);
  const [loading, setLoading] = useState(true);
  const [sample, setSample] = useState(false);

  useEffect(() => {
    let alive = true;
    getLongTailSpotlightLive()
      .then((s) => {
        if (!alive) return;
        if (s) {
          setSpotlight(s);
          setSample(false);
        } else {
          setSpotlight(getLongTailSpotlight());
          setSample(true);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setSpotlight(getLongTailSpotlight());
        setSample(true);
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (loading || !spotlight) {
    return (
      <div>
        <SectionHeading
          title="Today's long-tail spotlight"
          subtitle="A token outside the top 100 that moved a lot today, explained honestly — never a signal to buy."
        />
        <DataNotice loading />
      </div>
    );
  }

  const { token, reason, category } = spotlight;
  const isUp = token.change24h >= 0;

  return (
    <div>
      <SectionHeading
        title="Today's long-tail spotlight"
        subtitle="A token outside the top 100 that moved a lot today, explained honestly — never a signal to buy."
      />
      <DataNotice sample={sample} />

      <Card style={{ padding: 0, overflow: 'hidden', marginBottom: 20 }}>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          style={{ padding: '26px 24px', background: colors.banner }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                <span style={{ fontWeight: 800, fontSize: 20, color: colors.bannerText }}>{token.symbol}</span>
                <Pill label={category} tone="coral" />
                {token.marketCapRank && <Pill label={`Rank #${token.marketCapRank.toLocaleString()}`} tone="neutral" />}
              </div>
              <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.85)' }}>{token.name}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: colors.bannerText }}>{formatUsd(token.priceUsd)}</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: 'rgba(255,255,255,0.92)' }}>
                {formatPct(token.change24h)} today
              </div>
            </div>
          </div>
          <div style={{ marginTop: 14 }}>
            <Sparkline points={token.sparkline} positive={isUp} width={260} height={56} colorOverride="#ffffff" />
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
