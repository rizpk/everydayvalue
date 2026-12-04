import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getWalletHoldings } from '../mockData';
import { colors, fontSans, fontSerif, formatPct, formatUsd } from '../theme';
import { Card, Button, SectionHeading } from './Primitives';

export const WalletView: React.FC = () => {
  const [address, setAddress] = useState('');
  const [loaded, setLoaded] = useState(false);
  const holdings = loaded ? getWalletHoldings(address) : [];

  const totalValue = holdings.reduce((a, h) => a + h.valueUsd, 0);
  const weightedChange =
    totalValue > 0 ? holdings.reduce((a, h) => a + h.change24h * (h.valueUsd / totalValue), 0) : 0;
  const isUp = weightedChange >= 0;

  return (
    <div>
      <SectionHeading
        title="What does this mean for your wallet?"
        subtitle="Paste a Solana wallet address — see the same plain-language translation applied to your real holdings, not a hypothetical."
      />

      <Card style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Paste a Solana wallet address"
            style={{
              flex: 1,
              minWidth: 220,
              background: colors.bgElevated,
              border: `1.5px solid ${colors.border}`,
              borderRadius: 10,
              padding: '11px 14px',
              color: colors.textPrimary,
              fontSize: 14,
              fontFamily: fontSans,
            }}
          />
          <Button onClick={() => setLoaded(true)}>See what it means</Button>
        </div>
        <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 10 }}>
          Showing a sample wallet below until a Solana RPC connection is wired in.
        </div>
      </Card>

      <AnimatePresence>
        {loaded && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
            <Card style={{ padding: 0, overflow: 'hidden', marginBottom: 20 }}>
              <div style={{ padding: '26px 24px', background: isUp ? colors.accentSoft : colors.coralSoft }}>
                <div style={{ fontFamily: fontSerif, fontSize: 22, lineHeight: 1.4, color: colors.textPrimary, maxWidth: 600 }}>
                  Your wallet is worth{' '}
                  <strong>{formatUsd(totalValue)}</strong> today, {isUp ? 'up' : 'down'} about{' '}
                  <strong style={{ color: isUp ? colors.accent : colors.coral }}>{Math.abs(weightedChange).toFixed(1)}%</strong>{' '}
                  from yesterday.
                </div>
              </div>
            </Card>

            <SectionHeading title="Your holdings, translated" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {holdings.map((h, i) => (
                <motion.div
                  key={h.mint}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: i * 0.05 }}
                >
                  <Card style={{ padding: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 15, color: colors.textPrimary }}>{h.symbol}</div>
                        <div style={{ fontSize: 12, color: colors.textMuted }}>{h.name}</div>
                      </div>
                      <div style={{ fontSize: 12.5, color: colors.textSecondary, fontFamily: fontSans }}>
                        {h.amount.toLocaleString(undefined, { maximumFractionDigits: 2 })} {h.symbol}
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 700, fontSize: 14.5, color: colors.textPrimary }}>{formatUsd(h.valueUsd)}</div>
                        <div style={{ fontSize: 12.5, fontWeight: 700, color: h.change24h >= 0 ? colors.accent : colors.coral }}>
                          {formatPct(h.change24h)} today
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
