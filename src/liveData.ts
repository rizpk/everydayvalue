/*
 * Live data layer for EverydayValue — CoinGecko Pro API + Solana RPC (Helius).
 * See README.md "Keeping your API keys safe" before using this file.
 */

import type { TokenInfo, WhatIfResult, VolatilityRating, LongTailSpotlight, WalletHolding } from './mockData';

const COINGECKO_BASE = 'https://pro-api.coingecko.com/api/v3';

function getCoinGeckoKey(): string {
  const key = import.meta.env.VITE_COINGECKO_API_KEY;
  if (!key) {
    throw new Error(
      'Missing VITE_COINGECKO_API_KEY. Copy .env.example to .env and add your CoinGecko Pro API key.',
    );
  }
  return key;
}

function getSolanaRpcUrl(): string {
  const url = import.meta.env.VITE_SOLANA_RPC_URL;
  if (!url) {
    throw new Error(
      'Missing VITE_SOLANA_RPC_URL. Copy .env.example to .env and add your Helius RPC URL (with its api-key query param).',
    );
  }
  return url;
}

async function coingeckoFetch(path: string, params: Record<string, string> = {}): Promise<any> {
  const url = new URL(`${COINGECKO_BASE}${path}`);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const res = await fetch(url.toString(), {
    headers: { 'x-cg-pro-api-key': getCoinGeckoKey() },
  });
  if (!res.ok) {
    throw new Error(`CoinGecko API error ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

const TOKEN_IDS: { id: string; symbol: string; name: string }[] = [
  { id: 'solana', symbol: 'SOL', name: 'Solana' },
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin' },
  { id: 'ethereum', symbol: 'ETH', name: 'Ethereum' },
  { id: 'jupiter-exchange-solana', symbol: 'JUP', name: 'Jupiter' },
  { id: 'pyth-network', symbol: 'PYTH', name: 'Pyth Network' },
];

export async function getTokensLive(): Promise<TokenInfo[]> {
  const ids = TOKEN_IDS.map((t) => t.id).join(',');
  const markets = await coingeckoFetch('/coins/markets', {
    vs_currency: 'usd',
    ids,
    sparkline: 'true',
    price_change_percentage: '24h,7d,30d',
  });
  return markets.map((m: any) => ({
    id: m.id,
    symbol: m.symbol.toUpperCase(),
    name: m.name,
    priceUsd: m.current_price,
    change24h: m.price_change_percentage_24h_in_currency ?? 0,
    change7d: m.price_change_percentage_7d_in_currency ?? 0,
    change30d: m.price_change_percentage_30d_in_currency ?? 0,
    marketCapRank: m.market_cap_rank,
    sparkline: m.sparkline_in_7d?.price ?? [],
  }));
}

export async function getTokenLive(id: string): Promise<TokenInfo | undefined> {
  const tokens = await getTokensLive();
  return tokens.find((t) => t.id === id);
}

export async function computeWhatIfLive(tokenId: string, investedUsd: number, monthsAgo: number): Promise<WhatIfResult | null> {
  const token = await getTokenLive(tokenId);
  if (!token) return null;

  const boughtDate = new Date();
  boughtDate.setMonth(boughtDate.getMonth() - monthsAgo);
  const dd = String(boughtDate.getDate()).padStart(2, '0');
  const mm = String(boughtDate.getMonth() + 1).padStart(2, '0');
  const yyyy = boughtDate.getFullYear();
  const dateStr = `${dd}-${mm}-${yyyy}`;

  const history = await coingeckoFetch(`/coins/${tokenId}/history`, { date: dateStr });
  const priceAtBuy = history?.market_data?.current_price?.usd;
  if (!priceAtBuy) return null;

  const unitsBought = investedUsd / priceAtBuy;
  const valueNow = unitsBought * token.priceUsd;
  const gainUsd = valueNow - investedUsd;
  const gainPct = (gainUsd / investedUsd) * 100;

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

export async function getVolatilityRatingLive(tokenId: string): Promise<VolatilityRating | null> {
  const chart = await coingeckoFetch(`/coins/${tokenId}/market_chart`, {
    vs_currency: 'usd',
    days: '30',
    interval: 'daily',
  });
  const prices: [number, number][] = chart?.prices ?? [];
  if (prices.length < 3) return null;

  const dailyReturns: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    dailyReturns.push((prices[i][1] - prices[i - 1][1]) / prices[i - 1][1]);
  }
  const mean = dailyReturns.reduce((a, b) => a + b, 0) / dailyReturns.length;
  const variance = dailyReturns.reduce((a, b) => a + (b - mean) ** 2, 0) / dailyReturns.length;
  const dailyStdDevPct = Math.sqrt(variance) * 100;
  const weeklySwingPct = dailyStdDevPct * Math.sqrt(7);

  const match = COMPARISON_LABELS.find((c) => weeklySwingPct <= c.max) ?? COMPARISON_LABELS[COMPARISON_LABELS.length - 1];
  return { tokenId, weeklySwingPct, comparisonLabel: match.label, tier: match.tier };
}

export async function getLongTailSpotlightLive(): Promise<LongTailSpotlight | null> {
  const trending = await coingeckoFetch('/search/trending');
  const candidates = (trending?.coins ?? [])
    .map((c: any) => c.item)
    .filter((c: any) => !c.market_cap_rank || c.market_cap_rank > 100);
  if (candidates.length === 0) return null;

  const pick = candidates[Math.floor(Math.random() * candidates.length)];
  const token = await getTokenLive(pick.id).catch(() => undefined);
  if (!token) return null;

  return {
    token,
    reason: `${token.name} is trending on CoinGecko right now, which usually means a burst of search and social attention — attention that moves a thinly-traded token's price more than it would a larger one.`,
    category: token.marketCapRank && token.marketCapRank > 1000 ? 'Deep long-tail' : 'Long-tail',
  };
}

export async function getWalletHoldingsLive(address: string): Promise<WalletHolding[]> {
  const rpcUrl = getSolanaRpcUrl();

  const rpcRes = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'getTokenAccountsByOwner',
      params: [
        address,
        { programId: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA' },
        { encoding: 'jsonParsed' },
      ],
    }),
  });
  if (!rpcRes.ok) {
    throw new Error(`Solana RPC error ${rpcRes.status}: ${await rpcRes.text()}`);
  }
  const rpcJson = await rpcRes.json();
  if (rpcJson.error) {
    throw new Error(`Solana RPC error: ${rpcJson.error.message}`);
  }

  const accounts = rpcJson.result?.value ?? [];
  const balances: { mint: string; amount: number }[] = accounts
    .map((acc: any) => {
      const info = acc.account?.data?.parsed?.info;
      const amount = info?.tokenAmount?.uiAmount ?? 0;
      return { mint: info?.mint, amount };
    })
    .filter((b: any) => b.mint && b.amount > 0);

  if (balances.length === 0) return [];

  const mints = balances.map((b) => b.mint).join(',');
  const priceData = await coingeckoFetch(`/onchain/simple/networks/solana/token_price/${mints}`, {
    include_24hr_price_change: 'true',
  });
  const tokenPrices = priceData?.data?.attributes?.token_prices ?? {};
  const priceChanges = priceData?.data?.attributes?.h24_price_change_percentage ?? {};

  return balances.map((b) => ({
    mint: b.mint,
    symbol: b.mint.slice(0, 4).toUpperCase(),
    name: 'Unknown token',
    amount: b.amount,
    priceUsd: parseFloat(tokenPrices[b.mint] ?? '0'),
    valueUsd: b.amount * parseFloat(tokenPrices[b.mint] ?? '0'),
    change24h: parseFloat(priceChanges[b.mint] ?? '0'),
  }));
}
