import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getHoldingInsightLive, getWalletHoldingsLive, type HoldingInsight } from '../liveData';
import { formatRelatableAmount, type TokenInfo, type WalletHolding } from '../mockData';
import { getTick, usePriceTicks, type TickInfo } from '../usePriceTicks';
import { CoinSearch } from './CoinSearch';
import { fontSans, fontSerif, formatPct, formatUsd, useThemeColors } from '../theme';
import { Button, Card, CountUp, FeedPausedNote, FlashText, Pill, SectionHeading, Skeleton } from './Primitives';

/** One holding's three plain-language answers, from real data. */
const HoldingCard: React.FC<{
  symbol: string;
  name: string;
  amount: number;
  valueUsd: number;
  change24h: number | null;
  insight?: HoldingInsight | null;
  insightLoading?: boolean;
  tick?: TickInfo | null;
  highlight?: boolean;
  note?: string;
}> = ({ symbol, name, amount, valueUsd, change24h, insight, insightLoading, tick, highlight, note }) => {
  const colors = useThemeColors();
  const changeAbs = change24h != null ? (Math.abs(change24h) / 100) * valueUsd : null;
  const buyingPowerPct =
    change24h != null ? (Math.abs(change24h) / (100 + change24h)) * 100 : null;

  const whatIfLine = (w: { costThen: number; valueNow: number; gainPct: number; note?: string } | null, when: string) => {
    if (!w) return null;
    const up = w.gainPct >= 0;
    return (
      <div>
        If you&rsquo;d bought your {amount.toLocaleString(undefined, { maximumFractionDigits: 2 })} {symbol}{' '}
        {when}, it would have cost {formatUsd(w.costThen)} — today it&rsquo;s worth {formatUsd(w.valueNow)},{' '}
        {up ? 'up' : 'down'} {Math.abs(w.gainPct).toFixed(1)}%.
        {w.note && <> ({w.note}.)</>}
      </div>
    );
  };

  return (
    <Card
      style={{
        padding: 18,
        border: highlight ? `2px solid ${colors.accent}` : undefined,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: 16, color: colors.textPrimary }}>{symbol}</div>
          <div style={{ fontSize: 12, color: colors.textMuted }}>{name}</div>
          {note && <div style={{ fontSize: 12, color: colors.accent, marginTop: 4, fontWeight: 700 }}>{note}</div>}
        </div>
        <div style={{ fontSize: 12.5, color: colors.textSecondary }}>
          {amount.toLocaleString(undefined, { maximumFractionDigits: 4 })} {symbol}
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontWeight: 700, fontSize: 15, color: colors.textPrimary }}>
            <FlashText tick={tick}>
              <CountUp value={valueUsd} format={formatUsd} />
            </FlashText>
          </div>
          <div
            style={{
              fontSize: 12.5,
              fontWeight: 700,
              color: change24h == null ? colors.textMuted : change24h >= 0 ? colors.positive : colors.negative,
            }}
          >
            {change24h == null ? '— today' : `${formatPct(change24h)} today`}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, borderTop: `1px solid ${colors.borderSoft}`, paddingTop: 14 }}>
        <div>
          <div style={qStyle}>What if I&rsquo;d bought?</div>
          {insightLoading ? (
            <Skeleton height={14} style={{ marginBottom: 6 }} />
          ) : insight && (insight.whatIf1m || insight.whatIf12m) ? (
            <div style={aStyle}>
              {whatIfLine(insight.whatIf1m, 'a month ago')}
              {whatIfLine(insight.whatIf12m, 'a year ago')}
            </div>
          ) : (
            <div style={aStyle}>
              No public price history for {symbol}, so we can&rsquo;t work out what your holding would have cost
              earlier. Nothing here is a guess.
            </div>
          )}
        </div>

        <div>
          <div style={qStyle}>How wild is it?</div>
          {insightLoading ? (
            <Skeleton height={14} />
          ) : insight?.volatility ? (
            <div style={aStyle}>
              <Pill
                label={insight.volatility.tier === 'calm' ? 'Calm' : insight.volatility.tier === 'moderate' ? 'Moderate' : insight.volatility.tier === 'wild' ? 'Wild' : 'Extreme'}
                tone={insight.volatility.tier === 'calm' ? 'positive' : insight.volatility.tier === 'moderate' ? 'caution' : 'negative'}
              />{' '}
              <span style={{ marginLeft: 6 }}>
                ~{insight.volatility.weeklySwingPct.toFixed(0)}% typical weekly swing — {symbol} typically{' '}
                {insight.volatility.comparisonLabel}.
              </span>
            </div>
          ) : (
            <div style={aStyle}>
              No public price history for {symbol}, so we can&rsquo;t grade how wild it is.
            </div>
          )}
        </div>

        <div>
          <div style={qStyle}>What does today&rsquo;s move mean to you?</div>
          <div style={aStyle}>
            {change24h == null || changeAbs == null ? (
              <>No 24h change is published for {symbol}, so today&rsquo;s move on your holding can&rsquo;t be measured.</>
            ) : (
              <>
                {symbol} is {formatPct(change24h)} today, so your holding is {change24h >= 0 ? 'up' : 'down'}{' '}
                {formatUsd(changeAbs)} — that&rsquo;s roughly{' '}
                {changeAbs < 0.01 ? 'less than a cent' : formatRelatableAmount(changeAbs)}. Your{' '}
                {formatUsd(valueUsd)} of {symbol} buys about {buyingPowerPct != null ? buyingPowerPct.toFixed(1) : '0'}%{' '}
                {change24h >= 0 ? 'less' : 'more'} than it did yesterday.
              </>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};

const qStyle: React.CSSProperties = {
  fontSize: 12.5,
  color: '#707b76',
  marginBottom: 5,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.03em',
};

const aStyle: React.CSSProperties = {
  fontSize: 14,
  color: '#aab3ac',
  lineHeight: 1.6,
};

export const WalletView: React.FC = () => {
  const colors = useThemeColors();
  const [address, setAddress] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [holdings, setHoldings] = useState<WalletHolding[]>([]);
  const [hiddenStables, setHiddenStables] = useState(0);
  const [insights, setInsights] = useState<Record<string, HoldingInsight>>({});
  const [insightsPending, setInsightsPending] = useState<Record<string, boolean>>({});
  const [checked, setChecked] = useState<TokenInfo | null>(null);
  const [highlightMint, setHighlightMint] = useState<string | null>(null);

  const tickIds = useMemo(() => {
    const ids = new Set<string>();
    holdings.forEach((h) => {
      if (h.coingeckoId) ids.add(h.coingeckoId);
    });
    if (checked) ids.add(checked.id);
    return [...ids];
  }, [holdings, checked]);
  const ticks = usePriceTicks(tickIds);

  const displayHoldings = useMemo(
    () =>
      holdings.map((h) => {
        const p = h.coingeckoId ? ticks.prices[h.coingeckoId] : undefined;
        if (!p) return h;
        return { ...h, priceUsd: p.priceUsd, valueUsd: h.amount * p.priceUsd, change24h: p.change24h ?? h.change24h };
      }),
    [holdings, ticks],
  );

  const checkedDisplay = useMemo(() => {
    if (!checked) return null;
    const p = ticks.prices[checked.id];
    const price = p ? p.priceUsd : checked.priceUsd;
    const amount = 100 / checked.priceUsd;
    return {
      ...checked,
      priceUsd: price,
      amount,
      valueUsd: amount * price,
      change24h: p?.change24h ?? checked.change24h,
    };
  }, [checked, ticks]);

  const loadInsights = async (list: { key: string; cgId: string; amount: number; priceUsd: number }[]) => {
    const pending: Record<string, boolean> = {};
    list.forEach((h) => {
      pending[h.key] = true;
    });
    setInsightsPending((prev) => ({ ...prev, ...pending }));
    for (let i = 0; i < list.length; i += 2) {
      const batch = list.slice(i, i + 2);
      const results = await Promise.all(
        batch.map(async (h) => {
          try {
            return [h.key, await getHoldingInsightLive(h.cgId, h.amount, h.priceUsd)] as const;
          } catch {
            return [h.key, null] as const;
          }
        }),
      );
      setInsights((prev) => {
        const next = { ...prev };
        results.forEach(([k, ins]) => {
          if (ins) next[k] = ins;
        });
        return next;
      });
      setInsightsPending((prev) => {
        const next = { ...prev };
        batch.forEach((h) => {
          delete next[h.key];
        });
        return next;
      });
      // One chart call per holding now (not four), but the public tier
      // still rate-limits bursts — pause between batches.
      if (i + 2 < list.length) await new Promise((r) => setTimeout(r, 1000));
    }
  };

  const load = async () => {
    setLoading(true);
    setError(null);
    setLoaded(false);
    setInsights({});
    setHiddenStables(0);
    setChecked(null);
    try {
      const { holdings: h, hiddenStableCount } = await getWalletHoldingsLive(address);
      setHoldings(h);
      setHiddenStables(hiddenStableCount);
      setLoaded(true);
      const withCg = h
        .filter((x) => x.coingeckoId)
        .map((x) => ({ key: x.mint, cgId: x.coingeckoId as string, amount: x.amount, priceUsd: x.priceUsd }));
      if (withCg.length > 0) void loadInsights(withCg);
    } catch (e: any) {
      setError(e?.message ?? 'Could not load this wallet.');
    } finally {
      setLoading(false);
    }
  };

  const totalValue = displayHoldings.reduce((a, h) => a + h.valueUsd, 0);
  const pricedValue = displayHoldings.filter((h) => h.change24h != null).reduce((a, h) => a + h.valueUsd, 0);
  const weightedChange =
    pricedValue > 0
      ? displayHoldings.reduce((a, h) => a + (h.change24h ?? 0) * (h.valueUsd / pricedValue), 0)
      : 0;
  const hasChange = pricedValue > 0;
  const isUp = weightedChange >= 0;

  const pickCoin = (t: TokenInfo) => {
    const held = holdings.find((h) => h.coingeckoId === t.id || h.symbol === t.symbol);
    if (held) {
      setHighlightMint(held.mint);
      setChecked(null);
      setTimeout(() => {
        document.getElementById(`wallet-holding-${held.mint}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 50);
      return;
    }
    setHighlightMint(null);
    setChecked(t);
    const key = `check:${t.id}`;
    const amount = 100 / t.priceUsd;
    void loadInsights([{ key, cgId: t.id, amount, priceUsd: t.priceUsd }]);
  };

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
            onKeyDown={(e) => {
              if (e.key === 'Enter' && address.trim() && !loading) load();
            }}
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
          <Button onClick={load} disabled={loading || !address.trim()}>
            {loading ? 'Loading…' : 'See what it means'}
          </Button>
        </div>
        <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 10 }}>
          Read-only — your address is only used to look up public on-chain balances. No wallet connection, no
          signing, nothing leaves your browser except the public lookup.
        </div>
        {error && (
          <div
            style={{
              marginTop: 12,
              background: colors.negativeSoft,
              border: `1px solid ${colors.negative}`,
              borderRadius: 10,
              padding: '10px 14px',
              fontSize: 13.5,
              color: colors.negative,
              lineHeight: 1.5,
            }}
          >
            Couldn't load this wallet: {error}
          </div>
        )}
      </Card>

      <AnimatePresence>
        {loaded && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
            {holdings.length === 0 ? (
              <Card style={{ background: colors.bgElevated }}>
                <div style={{ fontSize: 14, color: colors.textSecondary, lineHeight: 1.6 }}>
                  {hiddenStables > 0 ? (
                    <>
                      This wallet only holds stablecoins ({hiddenStables} hidden) — dollar-pegged tokens
                      whose value barely moves, so there is nothing here to translate. Nothing else was
                      found to show.
                    </>
                  ) : (
                    <>
                      This wallet holds nothing we could price right now — it may be empty, or it may hold tokens
                      too new to have a public price yet. Nothing here is a guess: if we can't see a holding, we
                      don't show one.
                    </>
                  )}
                </div>
              </Card>
            ) : (
              <>
                {ticks.feedPaused && <FeedPausedNote />}
                <Card style={{ padding: 0, overflow: 'hidden', marginBottom: 20 }}>
                  <div style={{ padding: '26px 24px', background: colors.banner }}>
                    <div style={{ fontFamily: fontSerif, fontSize: 22, lineHeight: 1.4, color: colors.bannerText, maxWidth: 600 }}>
                      Your wallet is worth{' '}
                      <strong>
                        <CountUp value={totalValue} format={formatUsd} />
                      </strong>{' '}
                      today
                      {hasChange ? (
                        <>
                          , {isUp ? 'up' : 'down'} about{' '}
                          <strong>{Math.abs(weightedChange).toFixed(1)}%</strong> from yesterday.
                        </>
                      ) : (
                        <>.</>
                      )}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.8)', marginTop: 10 }}>
                      {holdings.length} holding{holdings.length === 1 ? '' : 's'} priced live. Tokens we can't
                      price are left out rather than guessed.
                      {hiddenStables > 0 && (
                        <>
                          {' '}Stablecoins hidden ({hiddenStables}) — dollar-pegged tokens like USDC aren&rsquo;t
                          shown: their value barely moves, so there&rsquo;s nothing to translate, and they
                          don&rsquo;t count toward the total above.
                        </>
                      )}
                    </div>
                  </div>
                </Card>

                <SectionHeading title="Your holdings, translated" />
                <CoinSearch onSelect={pickCoin} placeholder="Search any coin — jump to a holding, or check one you don't hold yet…" />

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {displayHoldings.map((h, i) => (
                    <motion.div
                      key={h.mint}
                      id={`wallet-holding-${h.mint}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: Math.min(i, 8) * 0.05 }}
                    >
                      <HoldingCard
                        symbol={h.symbol}
                        name={h.name}
                        amount={h.amount}
                        valueUsd={h.valueUsd}
                        change24h={h.change24h}
                        insight={insights[h.mint]}
                        insightLoading={!!insightsPending[h.mint]}
                        tick={h.coingeckoId ? getTick(ticks, h.coingeckoId) : undefined}
                        highlight={highlightMint === h.mint}
                      />
                    </motion.div>
                  ))}

                  {checkedDisplay && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25 }}
                    >
                      <HoldingCard
                        symbol={checkedDisplay.symbol}
                        name={checkedDisplay.name}
                        amount={checkedDisplay.amount}
                        valueUsd={checkedDisplay.valueUsd}
                        change24h={checkedDisplay.change24h}
                        insight={insights[`check:${checkedDisplay.id}`]}
                        insightLoading={!!insightsPending[`check:${checkedDisplay.id}`]}
                        tick={getTick(ticks, checkedDisplay.id)}
                        note={`As if you held $100 of ${checkedDisplay.symbol} — not in this wallet`}
                      />
                    </motion.div>
                  )}
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
