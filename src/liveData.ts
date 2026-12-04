/*
 * Live data layer for EverydayValue — keyless by default.
 *
 * No API key is required to run this app, and NO key is ever baked into
 * the build. By default it uses the free, keyless public endpoints:
 *   - CoinGecko public API  https://api.coingecko.com/api/v3 (no key header)
 *   - Solana public RPC     https://api.mainnet-beta.solana.com
 *   - GeckoTerminal public API (token prices by mint, for the wallet view)
 *
 * OPTIONAL upgrade, TailSqueeze-style: the owner can paste their own
 * CoinGecko Pro key and/or a Helius RPC URL into the in-app Settings
 * panel. Those values live ONLY in that user's browser localStorage —
 * never in code, never in the repo, never in the shipped bundle — and
 * are sent only to the API they belong to. Settings validates each one
 * with a cheap live call before saving, and offers a "Forget" button.
 * With a Pro key saved, CoinGecko calls switch to the Pro host
 * (pro-api.coingecko.com) with the x-cg-pro-api-key header; with an RPC
 * URL saved, the wallet view uses that endpoint instead of the public one.
 * With neither saved, everything works on the public endpoints.
 */

import type { TokenInfo, WhatIfResult, VolatilityRating, LongTailSpotlight, WalletHolding } from './mockData';

const COINGECKO_PUBLIC = 'https://api.coingecko.com/api/v3';
const COINGECKO_PRO = 'https://pro-api.coingecko.com/api/v3';
const SOLANA_PUBLIC_RPC = 'https://api.mainnet-beta.solana.com';
const GECKOTERMINAL_BASE = 'https://api.geckoterminal.com/api/v2';
const SOL_MINT = 'So11111111111111111111111111111111111111112';
const TOKEN_PROGRAM_ID = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';

/** localStorage keys for the optional, user-pasted credentials. */
export const LS_CG_KEY = 'ev_cg_pro_key';
export const LS_RPC_URL = 'ev_solana_rpc_url';

function lsGet(key: string): string | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function lsSet(key: string, value: string): void {
  window.localStorage.setItem(key, value);
}

function lsDel(key: string): void {
  window.localStorage.removeItem(key);
}

/** Optional Pro key the user pasted in Settings — absent in normal use. */
export function getSavedCoinGeckoKey(): string | null {
  return lsGet(LS_CG_KEY);
}

export function getSavedRpcUrl(): string | null {
  return lsGet(LS_RPC_URL);
}

export function hasSavedKeys(): boolean {
  return !!getSavedCoinGeckoKey() || !!getSavedRpcUrl();
}

/** Forget every saved credential (Settings "Forget" button). */
export function forgetSavedKeys(): void {
  lsDel(LS_CG_KEY);
  lsDel(LS_RPC_URL);
}

/**
 * Validate a CoinGecko Pro key with one cheap live call before saving.
 * Returns null on success, or an error message to show the user.
 */
export async function testCoinGeckoKey(key: string): Promise<string | null> {
  const trimmed = key.trim();
  if (!trimmed) return 'Paste a key first.';
  try {
    const url = new URL(`${COINGECKO_PRO}/coins/markets`);
    url.searchParams.set('vs_currency', 'usd');
    url.searchParams.set('ids', 'bitcoin');
    const res = await fetch(url.toString(), { headers: { 'x-cg-pro-api-key': trimmed } });
    if (!res.ok) return `CoinGecko rejected the key (HTTP ${res.status}). Check it and try again.`;
    lsSet(LS_CG_KEY, trimmed);
    return null;
  } catch (e: any) {
    return `Could not reach CoinGecko: ${e?.message ?? 'network error'}.`;
  }
}

/** Validate an RPC URL with a getHealth call before saving. */
export async function testRpcUrl(url: string): Promise<string | null> {
  const trimmed = url.trim();
  if (!trimmed) return 'Paste an RPC URL first.';
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return 'That is not a valid URL.';
  }
  if (parsed.protocol !== 'https:') return 'Use an https:// RPC URL.';
  try {
    const res = await fetch(trimmed, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getHealth' }),
    });
    if (!res.ok) return `RPC endpoint answered HTTP ${res.status}. Check the URL and try again.`;
    const json = await res.json();
    if (json.error) return `RPC error: ${json.error.message}`;
    lsSet(LS_RPC_URL, trimmed);
    return null;
  } catch (e: any) {
    return `Could not reach that RPC URL: ${e?.message ?? 'network error'}.`;
  }
}

function getSolanaRpcUrl(): string {
  return getSavedRpcUrl() || SOLANA_PUBLIC_RPC;
}

async function coingeckoFetch(path: string, params: Record<string, string> = {}): Promise<any> {
  const key = getSavedCoinGeckoKey();
  const base = key ? COINGECKO_PRO : COINGECKO_PUBLIC;
  const url = new URL(`${base}${path}`);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const headers: Record<string, string> = {};
  if (key) headers['x-cg-pro-api-key'] = key;
  const res = await fetch(url.toString(), { headers });
  if (!res.ok) {
    throw new Error(`CoinGecko API error ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  return res.json();
}

/** Tiny in-memory cache so switching tabs does not re-hit the rate limit. */
const cache = new Map<string, { at: number; value: any }>();
const CACHE_TTL_MS = 60_000;

async function cached<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value as T;
  const value = await fn();
  cache.set(key, { at: Date.now(), value });
  return value;
}

const TOKEN_IDS: { id: string; symbol: string; name: string }[] = [
  { id: 'solana', symbol: 'SOL', name: 'Solana' },
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin' },
  { id: 'ethereum', symbol: 'ETH', name: 'Ethereum' },
  { id: 'jupiter-exchange-solana', symbol: 'JUP', name: 'Jupiter' },
  { id: 'pyth-network', symbol: 'PYTH', name: 'Pyth Network' },
];

function toTokenInfo(m: any): TokenInfo {
  return {
    id: m.id,
    symbol: m.symbol.toUpperCase(),
    name: m.name,
    priceUsd: m.current_price,
    change24h: m.price_change_percentage_24h_in_currency ?? m.price_change_percentage_24h ?? 0,
    change7d: m.price_change_percentage_7d_in_currency ?? 0,
    change30d: m.price_change_percentage_30d_in_currency ?? 0,
    marketCapRank: m.market_cap_rank ?? null,
    sparkline: m.sparkline_in_7d?.price ?? [],
  };
}

export async function getTokensLive(): Promise<TokenInfo[]> {
  return cached('tokens', async () => {
    const ids = TOKEN_IDS.map((t) => t.id).join(',');
    const markets = await coingeckoFetch('/coins/markets', {
      vs_currency: 'usd',
      ids,
      sparkline: 'true',
      price_change_percentage: '24h,7d,30d',
    });
    return (markets as any[]).map(toTokenInfo);
  });
}

export async function getTokenLive(id: string): Promise<TokenInfo | undefined> {
  const tokens = await getTokensLive();
  return tokens.find((t) => t.id === id);
}

/**
 * Lightweight live prices for the tick poller: the /simple/price endpoint
 * (one small call for many coins). Used every ~12s so prices visibly tick;
 * the heavy /coins/markets call stays behind the 60s cache.
 */
export async function getSimplePricesLive(
  ids: string[],
): Promise<Record<string, { priceUsd: number; change24h: number | null }>> {
  if (ids.length === 0) return {};
  const json = await coingeckoFetch('/simple/price', {
    ids: ids.join(','),
    vs_currencies: 'usd',
    include_24hr_change: 'true',
  });
  const out: Record<string, { priceUsd: number; change24h: number | null }> = {};
  for (const [id, v] of Object.entries<any>(json)) {
    out[id] = { priceUsd: v.usd, change24h: v.usd_24h_change ?? null };
  }
  return out;
}

export interface CoinSearchResult {
  id: string;
  symbol: string;
  name: string;
  marketCapRank: number | null;
}

/** Debounced coin search (CoinGecko /search, keyless public by default). */
export async function searchCoins(query: string): Promise<CoinSearchResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const json = await coingeckoFetch('/search', { query: q });
  return ((json?.coins ?? []) as any[]).slice(0, 8).map((c) => ({
    id: c.id,
    symbol: (c.symbol ?? '').toUpperCase(),
    name: c.name ?? c.id,
    marketCapRank: c.market_cap_rank ?? null,
  }));
}

/** Full live TokenInfo for ANY coin id (not just the five defaults). */
export async function fetchTokenLive(id: string): Promise<TokenInfo | null> {
  return cached(`token-${id}`, async () => {
    const markets = await coingeckoFetch('/coins/markets', {
      vs_currency: 'usd',
      ids: id,
      sparkline: 'true',
      price_change_percentage: '24h,7d,30d',
    });
    const m = (markets as any[])[0];
    return m ? toTokenInfo(m) : null;
  });
}

/** Real historical price for a coin N months ago (CoinGecko /history). */
export async function getHistoryPriceLive(tokenId: string, monthsAgo: number): Promise<number | null> {
  return cached(`hist-${tokenId}-${monthsAgo}`, async () => {
    const boughtDate = new Date();
    boughtDate.setMonth(boughtDate.getMonth() - monthsAgo);
    const dd = String(boughtDate.getDate()).padStart(2, '0');
    const mm = String(boughtDate.getMonth() + 1).padStart(2, '0');
    const yyyy = boughtDate.getFullYear();
    const history = await coingeckoFetch(`/coins/${tokenId}/history`, {
      date: `${dd}-${mm}-${yyyy}`,
    });
    return history?.market_data?.current_price?.usd ?? null;
  });
}

export async function computeWhatIfLive(tokenId: string, investedUsd: number, monthsAgo: number): Promise<WhatIfResult | null> {
  const token = (await fetchTokenLive(tokenId)) ?? (await getTokenLive(tokenId));
  if (!token) return null;

  const priceAtBuy = await getHistoryPriceLive(tokenId, monthsAgo);
  if (!priceAtBuy) return null;

  const boughtDate = new Date();
  boughtDate.setMonth(boughtDate.getMonth() - monthsAgo);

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

export interface HoldingWhatIf {
  costThen: number;
  valueNow: number;
  gainPct: number;
}

export interface HoldingInsight {
  /** "If you'd bought your holding a month ago it would have cost…" */
  whatIf1m: HoldingWhatIf | null;
  /** Same, a year ago. */
  whatIf12m: HoldingWhatIf | null;
  volatility: VolatilityRating | null;
}

/**
 * The three wallet answers for one holding, from real data: what the
 * holding would have cost a month / a year ago (real history prices) and
 * its real 30-day volatility tier. Each part fails independently to null
 * — the card says so honestly instead of inventing a number.
 */
export async function getHoldingInsightLive(
  cgId: string,
  amount: number,
): Promise<HoldingInsight> {
  const [token, price1m, price12m, volatility] = await Promise.all([
    fetchTokenLive(cgId).catch(() => null),
    getHistoryPriceLive(cgId, 1).catch(() => null),
    getHistoryPriceLive(cgId, 12).catch(() => null),
    getVolatilityRatingLive(cgId).catch(() => null),
  ]);
  const mk = (priceAtBuy: number | null): HoldingWhatIf | null => {
    if (!token || priceAtBuy == null || priceAtBuy <= 0) return null;
    const costThen = amount * priceAtBuy;
    const valueNow = amount * token.priceUsd;
    return { costThen, valueNow, gainPct: ((valueNow - costThen) / costThen) * 100 };
  };
  return { whatIf1m: mk(price1m), whatIf12m: mk(price12m), volatility };
}

const COMPARISON_LABELS: { max: number; tier: VolatilityRating['tier']; label: string }[] = [
  { max: 4, tier: 'calm', label: 'about as calm as a savings bond — it barely moves week to week' },
  { max: 10, tier: 'moderate', label: 'swings about as much as a popular tech stock in a normal week' },
  { max: 22, tier: 'wild', label: 'swings more than most stocks — closer to a small-cap stock on an active week' },
  { max: 999, tier: 'extreme', label: "swings enough that its price can change by double digits in days — treat it like a lottery ticket, not a savings account" },
];

export async function getVolatilityRatingLive(tokenId: string): Promise<VolatilityRating | null> {
  return cached(`vol-${tokenId}`, async () => {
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
  });
}

/**
 * Real long-tail spotlight: the biggest 24h mover outside the top 100
 * from the live CoinGecko markets list. The reason is built only from
 * that token's live numbers (move, volume, rank) — no invented causes.
 */
export async function getLongTailSpotlightLive(): Promise<LongTailSpotlight | null> {
  return cached('spotlight', async () => {
    const markets = await coingeckoFetch('/coins/markets', {
      vs_currency: 'usd',
      order: 'market_cap_desc',
      per_page: '250',
      page: '1',
      sparkline: 'true',
      price_change_percentage: '24h',
    });
    const longTail = (markets as any[])
      .filter((m) => m.market_cap_rank && m.market_cap_rank > 100 && m.total_volume > 0)
      .map(toTokenInfo)
      .sort((a, b) => Math.abs(b.change24h) - Math.abs(a.change24h));
    if (longTail.length === 0) return null;

    const token = longTail[0];
    const raw = (markets as any[]).find((m) => m.id === token.id);
    const volume24h = raw?.total_volume ?? 0;
    const direction = token.change24h >= 0 ? 'rose' : 'fell';
    const volumeText =
      volume24h >= 1_000_000
        ? `$${(volume24h / 1_000_000).toFixed(1)} million changed hands in the last day`
        : volume24h > 0
          ? `about $${Math.round(volume24h).toLocaleString()} changed hands in the last day`
          : 'very little of it changed hands in the last day';
    const reason =
      `${token.name} ${direction} ${Math.abs(token.change24h).toFixed(1)}% in the last 24 hours, and ${volumeText}. ` +
      `It sits at rank #${token.marketCapRank} by market cap, so it is thinly traded compared with the big coins — ` +
      `for a token this size, a move like this usually means a small amount of buying or selling had an outsized effect, ` +
      `not that something fundamental changed.`;
    return {
      token,
      reason,
      category: token.marketCapRank && token.marketCapRank > 1000 ? 'Deep long-tail' : 'Long-tail',
    };
  });
}

async function solanaRpc(method: string, params: any[]): Promise<any> {
  const res = await fetch(getSolanaRpcUrl(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  if (!res.ok) {
    throw new Error(`Solana RPC error ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  const json = await res.json();
  if (json.error) throw new Error(`Solana RPC error: ${json.error.message}`);
  return json.result;
}

/** Keyless GeckoTerminal token prices + metadata, by mint address. */
async function geckoTerminalTokens(mints: string[]): Promise<Record<string, { symbol: string; name: string; priceUsd: number; coingeckoCoinId: string | null }>> {
  const out: Record<string, { symbol: string; name: string; priceUsd: number; coingeckoCoinId: string | null }> = {};
  // GeckoTerminal caps the multi-token endpoint at 30 addresses per call.
  for (let i = 0; i < mints.length; i += 30) {
    const chunk = mints.slice(i, i + 30);
    const res = await fetch(
      `${GECKOTERMINAL_BASE}/networks/solana/tokens/multi/${chunk.join(',')}`,
    );
    if (!res.ok) continue;
    const json = await res.json();
    for (const t of json?.data ?? []) {
      const a = t.attributes ?? {};
      const mint = a.address;
      if (!mint) continue;
      out[mint] = {
        symbol: (a.symbol ?? mint.slice(0, 4)).toUpperCase(),
        name: a.name ?? 'Unknown token',
        priceUsd: parseFloat(a.price_usd ?? '0'),
        coingeckoCoinId: a.coingecko_coin_id ?? null,
      };
    }
  }
  return out;
}

/**
 * Real wallet holdings from the public Solana RPC + GeckoTerminal prices.
 * Includes native SOL (getBalance) and SPL tokens (getTokenAccountsByOwner).
 * Returns [] for an empty wallet. Throws on a bad address or RPC failure —
 * callers show an honest error, never sample numbers.
 */
export async function getWalletHoldingsLive(address: string): Promise<WalletHolding[]> {
  const trimmed = address.trim();
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(trimmed)) {
    throw new Error('That does not look like a Solana wallet address. Check it and try again.');
  }

  const [solLamports, tokenAccounts] = await Promise.all([
    solanaRpc('getBalance', [trimmed]),
    solanaRpc('getTokenAccountsByOwner', [
      trimmed,
      { programId: TOKEN_PROGRAM_ID },
      { encoding: 'jsonParsed' },
    ]),
  ]);

  const balances: { mint: string; amount: number }[] = [];
  const solAmount = (solLamports?.value ?? 0) / 1e9;
  if (solAmount > 0) balances.push({ mint: SOL_MINT, amount: solAmount });

  for (const acc of tokenAccounts?.value ?? []) {
    const info = acc.account?.data?.parsed?.info;
    const amount = info?.tokenAmount?.uiAmount ?? 0;
    if (info?.mint && amount > 0) balances.push({ mint: info.mint, amount });
  }

  if (balances.length === 0) return [];

  const meta = await geckoTerminalTokens(balances.map((b) => b.mint));

  // Prices + 24h changes from CoinGecko where a CoinGecko id exists, so the
  // wallet's prices match the Home tab. Tokens without one keep the
  // GeckoTerminal price and get no 24h change (null, shown as "—").
  const cgIds = [...new Set(Object.values(meta).map((m) => m.coingeckoCoinId).filter((id): id is string => !!id))];
  let cgPrices: Record<string, { usd: number; usd_24h_change: number }> = {};
  if (cgIds.length > 0) {
    try {
      cgPrices = await coingeckoFetch('/simple/price', {
        ids: cgIds.join(','),
        vs_currencies: 'usd',
        include_24hr_change: 'true',
      });
    } catch {
      cgPrices = {};
    }
  }

  return balances
    .map((b) => {
      const m = meta[b.mint];
      const cg = m?.coingeckoCoinId ? cgPrices[m.coingeckoCoinId] : undefined;
      const priceUsd = cg?.usd ?? m?.priceUsd ?? 0;
      return {
        mint: b.mint,
        symbol: m?.symbol ?? b.mint.slice(0, 4).toUpperCase(),
        name: m?.name ?? 'Unknown token',
        amount: b.amount,
        priceUsd,
        valueUsd: b.amount * priceUsd,
        change24h: cg?.usd_24h_change ?? null,
        coingeckoId: m?.coingeckoCoinId ?? null,
      };
    })
    .filter((h) => h.valueUsd >= 0.01)
    .sort((a, b) => b.valueUsd - a.valueUsd)
    .slice(0, 25);
}
