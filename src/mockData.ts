/*
 * Mock data layer for EverydayValue.
 */

export interface TokenInfo {
  id: string;
  symbol: string;
  name: string;
  priceUsd: number;
  change24h: number;
  change7d: number;
  change30d: number;
  marketCapRank: number | null;
  sparkline: number[];
}

export interface WhatIfResult {
  investedUsd: number;
  boughtDate: string;
  priceAtBuy: number;
  priceNow: number;
  unitsBought: number;
  valueNow: number;
  gainUsd: number;
  gainPct: number;
}

export interface VolatilityRating {
  tokenId: string;
  weeklySwingPct: number;
  comparisonLabel: string;
  tier: 'calm' | 'moderate' | 'wild' | 'extreme';
}

export interface LongTailSpotlight {
  token: TokenInfo;
  reason: string;
  category: string;
}

export interface WalletHolding {
  mint: string;
  symbol: string;
  name: string;
  amount: number;
  priceUsd: number;
  valueUsd: number;
  /** 24h change in % — null when no venue publishes one (shown as "—", never 0). */
  change24h: number | null;
  /** CoinGecko id when GeckoTerminal knows one — needed for history/volatility. */
  coingeckoId?: string | null;
}

const TOKEN_CATALOG: { id: string; symbol: string; name: string; rank: number | null; basePrice: number }[] = [
  { id: 'solana', symbol: 'SOL', name: 'Solana', rank: 5, basePrice: 198.4 },
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', rank: 1, basePrice: 96500 },
  { id: 'ethereum', symbol: 'ETH', name: 'Ethereum', rank: 2, basePrice: 3650 },
  { id: 'jupiter-exchange-solana', symbol: 'JUP', name: 'Jupiter', rank: 78, basePrice: 0.82 },
  { id: 'pyth-network', symbol: 'PYTH', name: 'Pyth Network', rank: 112, basePrice: 0.28 },
  { id: 'flora-protocol', symbol: 'FLRA', name: 'Flora Protocol', rank: 340, basePrice: 1.42 },
  { id: 'driftwood', symbol: 'DRFT', name: 'Driftwood', rank: 890, basePrice: 0.065 },
  { id: 'sunray', symbol: 'SNRY', name: 'Sunray', rank: 1540, basePrice: 0.0038 },
];

function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function genSparkline(rnd: () => number, base: number, days = 30): number[] {
  const points: number[] = [];
  let price = base * (0.85 + rnd() * 0.3);
  for (let i = 0; i < days; i++) {
    price = Math.max(0.0000001, price * (1 + (rnd() - 0.48) * 0.055));
    points.push(price);
  }
  points[points.length - 1] = base;
  return points;
}

export function getTokens(): TokenInfo[] {
  return TOKEN_CATALOG.map((t, i) => {
    const rnd = seededRandom(i * 311 + 7);
    const sparkline = genSparkline(rnd, t.basePrice);
    const change24h = (rnd() - 0.45) * 10;
    const change7d = (rnd() - 0.45) * 22;
    const change30d = (rnd() - 0.4) * 45;
    return {
      id: t.id,
      symbol: t.symbol,
      name: t.name,
      priceUsd: t.basePrice,
      change24h,
      change7d,
      change30d,
      marketCapRank: t.rank,
      sparkline,
    };
  });
}

export function getToken(id: string): TokenInfo | undefined {
  return getTokens().find((t) => t.id === id);
}

export function computeWhatIf(tokenId: string, investedUsd: number, monthsAgo: number): WhatIfResult | null {
  const token = getToken(tokenId);
  if (!token) return null;
  const rnd = seededRandom(tokenId.length * 97 + monthsAgo * 13);
  const volatility = token.marketCapRank && token.marketCapRank < 20 ? 0.22 : 0.55;
  const drift = (rnd() - 0.42) * volatility * Math.sqrt(monthsAgo);
  const priceAtBuy = Math.max(0.0000001, token.priceUsd / (1 + drift));
  const unitsBought = investedUsd / priceAtBuy;
  const valueNow = unitsBought * token.priceUsd;
  const gainUsd = valueNow - investedUsd;
  const gainPct = (gainUsd / investedUsd) * 100;
  const boughtDate = new Date();
  boughtDate.setMonth(boughtDate.getMonth() - monthsAgo);
  return {
    investedUsd,
    boughtDate: boughtDate.toISOString(),
    priceAtBuy,
    priceNow: token.priceUsd,
    unitsBought,
    valueNow,
    gainUsd,
    gainPct,
  };
}

const COMPARISON_LABELS: { max: number; tier: VolatilityRating['tier']; label: string }[] = [
  { max: 4, tier: 'calm', label: 'about as calm as a savings bond — it barely moves week to week' },
  { max: 10, tier: 'moderate', label: 'swings about as much as a popular tech stock in a normal week' },
  { max: 22, tier: 'wild', label: 'swings more than most stocks — closer to a small-cap stock on an active week' },
  { max: 999, tier: 'extreme', label: "swings enough that its price can change by double digits in days — treat it like a lottery ticket, not a savings account" },
];

export function getVolatilityRating(tokenId: string): VolatilityRating | null {
  const token = getToken(tokenId);
  if (!token) return null;
  const rnd = seededRandom(tokenId.length * 211 + 3);
  const base = token.marketCapRank && token.marketCapRank < 10 ? 3 : token.marketCapRank && token.marketCapRank < 100 ? 9 : token.marketCapRank && token.marketCapRank < 1000 ? 20 : 38;
  const weeklySwingPct = base + rnd() * base * 0.6;
  const match = COMPARISON_LABELS.find((c) => weeklySwingPct <= c.max) ?? COMPARISON_LABELS[COMPARISON_LABELS.length - 1];
  return { tokenId, weeklySwingPct, comparisonLabel: match.label, tier: match.tier };
}

export function getLongTailSpotlight(): LongTailSpotlight {
  const tokens = getTokens().filter((t) => t.marketCapRank && t.marketCapRank > 100);
  const rnd = seededRandom(Math.floor(Date.now() / 86400000));
  const token = tokens[Math.floor(rnd() * tokens.length)];
  const reasons = [
    `Trading volume on ${token.symbol} roughly tripled in the last day after a popular Solana wallet app added support for it — more people could suddenly buy and sell it easily.`,
    `${token.name} got listed on a new exchange this week, which usually brings in a wave of new buyers and pushes the price around while things settle.`,
    `A handful of large holders ("whales") sold a chunk of their ${token.symbol} at once, which can swing the price hard for a token this small.`,
    `${token.name} was mentioned in a roundup of trending Solana projects, and attention like that often moves lightly-traded tokens more than it would a bigger one.`,
  ];
  return {
    token,
    reason: reasons[Math.floor(rnd() * reasons.length)],
    category: token.marketCapRank && token.marketCapRank > 1000 ? 'Deep long-tail' : 'Long-tail',
  };
}

export function getWalletHoldings(_address: string): WalletHolding[] {
  const rnd = seededRandom(555);
  const tokens = getTokens().slice(0, 5);
  return tokens.map((t) => {
    const amount = t.symbol === 'SOL' ? 4.2 + rnd() * 10 : 50 + rnd() * 2000;
    return {
      mint: `${t.symbol}mint`,
      symbol: t.symbol,
      name: t.name,
      amount,
      priceUsd: t.priceUsd,
      valueUsd: amount * t.priceUsd,
      change24h: t.change24h,
    };
  });
}

export function formatRelatableAmount(usd: number): string {
  // Round the parenthetical — the raw float printed as $211.14442396732994.
  const shown = usd >= 1000 ? usd.toLocaleString(undefined, { maximumFractionDigits: 0 }) : usd.toFixed(2);
  if (usd <= 15) return `a couple of coffees ($${shown})`;
  if (usd <= 60) return `a nice dinner out ($${shown})`;
  if (usd <= 150) return `a week of groceries ($${shown})`;
  if (usd <= 500) return `a tank of gas for a month ($${shown})`;
  return `a paycheck's worth ($${shown})`;
}
