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
/** phpflux relays (keys live server-side only, never in this app). */
const CG_RELAY = 'https://phpflux.com/coingecko-proxy.php';
const HELIUS_RELAY = 'https://phpflux.com/helius-proxy.php';
const SOL_MINT = 'So11111111111111111111111111111111111111112';
const TOKEN_PROGRAM_ID = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';

/**
 * Known Solana mint -> CoinGecko id, for tokens GeckoTerminal does not
 * link (or links under a wrapped id). Native SOL is the important one:
 * GeckoTerminal links the SOL mint to 'wrapped-solana', whose history
 * endpoints are thinner — the canonical 'solana' id is what Home and
 * the tick poller use, so the wallet must use it too, or SOL's what-if
 * and volatility answers never load.
 */
const MINT_TO_COINGECKO_ID: Record<string, string> = {
  [SOL_MINT]: 'solana',
  JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN: 'jupiter-exchange-solana',
  HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3UfNLc7M4hW9vA: 'pyth-network',
  DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPBw9w: 'bonk',
  EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm: 'dogwifcoin',
  '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5i9LY3QrkX6R': 'raydium',
  orcaEKTdK7RFz7s2oLh6p4P2G9bq3tX2tQJ9fW9r: 'orca',
};

/**
 * Stablecoins are NOT shown in the wallet — a dollar-pegged token's
 * what-if is ~$0 and its volatility ~0, so there is nothing to translate.
 * Three nets, so an unknown stable still gets caught:
 *  (a) verified Solana mints (from CoinGecko /coins/{id} platforms.solana),
 *  (b) known stable symbols / CoinGecko ids / names,
 *  (c) a peg check: priced within 1% of $1 AND dollar-named.
 */
const STABLE_MINTS = new Set([
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', // USDT
  'USDSwr9ApdHk5bvJKMjzff41FfuX8bSxdKcR81vTwcA', // USDS
  '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo', // PYUSD
  '9zNQRsGLjNKwCUU5Gq5LR8beUCPzQMVMqKAi3SSZh54u', // FDUSD
  'HzwqbKZw8HxMN6bF2yFZNrht3c2iXXzpKcFu7uBEDKtr', // EURC
  'HVbpJAQGNpkgBaYBZQBR1t7yFdvaYVp2vCQQfKKEN4tM', // PAX
]);
const STABLE_SYMBOLS = new Set([
  'USDC', 'USDT', 'DAI', 'USDS', 'PYUSD', 'FDUSD', 'TUSD', 'USD1', 'USDE',
  'USDH', 'UXD', 'EURC', 'EURS', 'USDA', 'USDY', 'CUSD', 'PAX', 'FRAX',
  'LUSD', 'USDN', 'USDD', 'USDP', 'UST', 'USTC',
]);
const STABLE_COINGECKO_IDS = new Set([
  'usd-coin', 'tether', 'dai', 'usds', 'paypal-usd', 'first-digital-usd',
  'true-usd', 'usd1', 'ethena-usd', 'euro-coin', 'paxos-standard', 'frax',
  'liquity-usd', 'usdd', 'frax-ether', 'usd-coin-wormhole',
]);

function isStablecoin(h: { mint: string; symbol: string; name: string; priceUsd: number; coingeckoId?: string | null }): boolean {
  if (STABLE_MINTS.has(h.mint)) return true;
  const sym = (h.symbol ?? '').toUpperCase();
  if (STABLE_SYMBOLS.has(sym)) return true;
  if (h.coingeckoId && STABLE_COINGECKO_IDS.has(h.coingeckoId)) return true;
  if (/stablecoin|usd coin|tether/i.test(h.name ?? '')) return true;
  // Peg safety net: priced within 1% of $1 and dollar-named.
  if (h.priceUsd >= 0.99 && h.priceUsd <= 1.01 && (/usd|dollar|stable/i.test(sym) || /dollar|stable/i.test(h.name ?? ''))) return true;
  return false;
}

/**
 * Resolve a holding to a CoinGecko id: known mint map first, then the
 * GeckoTerminal link, then a live symbol search (exact symbol match) as
 * a last resort. Returns null only when nothing resolves.
 */
async function resolveCoinGeckoId(
  mint: string,
  symbol: string,
  gtId: string | null | undefined,
): Promise<string | null> {
  if (MINT_TO_COINGECKO_ID[mint]) return MINT_TO_COINGECKO_ID[mint];
  if (gtId) return gtId;
  const sym = (symbol ?? '').trim();
  if (sym.length < 2) return null;
  try {
    const results = await searchCoins(sym);
    const exact = results.find((r) => r.symbol.toUpperCase() === sym.toUpperCase());
    return exact ? exact.id : null;
  } catch {
    return null;
  }
}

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

/**
 * Route order: (1) a user-pasted CoinGecko Pro key in Settings wins and
 * goes direct to the Pro host, exactly as before; (2) otherwise try the
 * phpflux relay first (Pro data, key server-side); (3) on ANY relay
 * failure — HTTP error, {"error":...} body, timeout, network failure —
 * fall back to the keyless public API. A dead relay costs one failed
 * request and nothing else; the app never shows fake data.
 */
async function coingeckoFetch(path: string, params: Record<string, string> = {}): Promise<any> {
  const key = getSavedCoinGeckoKey();
  if (key) {
    const url = new URL(`${COINGECKO_PRO}${path}`);
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    return fetchWithRetry(url.toString(), { headers: { 'x-cg-pro-api-key': key } });
  }
  try {
    const relayUrl = new URL(CG_RELAY);
    relayUrl.searchParams.set('path', path);
    Object.entries(params).forEach(([k, v]) => relayUrl.searchParams.set(k, v));
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const relayRes = await fetch(relayUrl.toString(), { signal: ctrl.signal });
      const relayJson = await relayRes.json().catch(() => null);
      if (relayRes.ok && relayJson && !relayJson.error) return relayJson;
    } finally {
      clearTimeout(timer);
    }
  } catch (_) {
    // Relay unreachable / timed out: fall through to the public API.
  }
  const url = new URL(`${COINGECKO_PUBLIC}${path}`);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  return fetchWithRetry(url.toString(), {});
}

/** GET with up-to-two retries on 429 (public tier rate limit). */
async function fetchWithRetry(url: string, init: RequestInit): Promise<any> {
  let lastError: Error | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, init);
    if (res.ok) return res.json();
    if (res.status === 429 && attempt < 2) {
      const retryAfter = Number(res.headers.get('retry-after') ?? '0');
      // CoinGecko asks for 60s; cap the wait at 30s per retry so one
      // throttled card does not stall the wallet for minutes.
      const waitMs = Math.min(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 5000, 30000);
      lastError = new Error(`CoinGecko API error 429: rate limited, retrying`);
      await new Promise((r) => setTimeout(r, waitMs));
      continue;
    }
    throw new Error(`CoinGecko API error ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  throw lastError ?? new Error('CoinGecko request failed');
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
  /** Set when the price series does not reach as far back as the label claims. */
  note?: string;
}

export interface HoldingInsight {
  /** "If you'd bought your holding a month ago it would have cost…" */
  whatIf1m: HoldingWhatIf | null;
  /** Same, a year ago. */
  whatIf12m: HoldingWhatIf | null;
  volatility: VolatilityRating | null;
}

/** Weekly-swing tier from a [timestamp, price] series (shared by the wallet and the Volatility tab). */
function volatilityFromPrices(prices: [number, number][], tokenId: string): VolatilityRating | null {
  if (prices.length < 3) return null;
  const dailyReturns: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    if (prices[i - 1][1] > 0) dailyReturns.push((prices[i][1] - prices[i - 1][1]) / prices[i - 1][1]);
  }
  if (dailyReturns.length < 3) return null;
  const mean = dailyReturns.reduce((a, b) => a + b, 0) / dailyReturns.length;
  const variance = dailyReturns.reduce((a, b) => a + (b - mean) ** 2, 0) / dailyReturns.length;
  const dailyStdDevPct = Math.sqrt(variance) * 100;
  const weeklySwingPct = dailyStdDevPct * Math.sqrt(7);
  const match = COMPARISON_LABELS.find((c) => weeklySwingPct <= c.max) ?? COMPARISON_LABELS[COMPARISON_LABELS.length - 1];
  return { tokenId, weeklySwingPct, comparisonLabel: match.label, tier: match.tier };
}

/**
 * The three wallet answers for one holding, from real data: what the
 * holding would have cost a month / a year ago and its real 30-day
 * volatility tier — all from ONE /market_chart call (365 days, daily).
 *
 * The old version used /history for the two what-if points plus a
 * separate market_chart call: /history returns no market_data for most
 * long-tail coins, so their cards said "no public price history" even
 * though the price series exists. One chart call also quarters the
 * request burst that used to trip the public rate limit.
 * Each part still fails independently to null — the card says so
 * honestly instead of inventing a number.
 */
export async function getHoldingInsightLive(
  cgId: string,
  amount: number,
  priceUsdNow: number,
): Promise<HoldingInsight> {
  const chart = await cached(`mc365-${cgId}`, async () =>
    coingeckoFetch(`/coins/${cgId}/market_chart`, {
      vs_currency: 'usd',
      days: '365',
      interval: 'daily',
    }),
  ).catch(() => null);
  // Drop zero/negative points (dead feeds) and anchor every window to the
  // series' own last timestamp — some long-tail series go stale for weeks,
  // and a window anchored to today would come back empty for them.
  const prices: [number, number][] = ((chart as any)?.prices ?? []).filter((p: [number, number]) => p[1] > 0);
  if (prices.length < 3) return { whatIf1m: null, whatIf12m: null, volatility: null };

  const lastTs = prices[prices.length - 1][0];
  const firstTs = prices[0][0];
  const spanDays = Math.max(1, Math.round((lastTs - firstTs) / 86400_000));

  // Price closest to a target timestamp (the series is daily, so the
  // nearest point is within a day of the real price then).
  const closestTo = (targetMs: number): number | null => {
    let best: [number, number] | null = null;
    for (const p of prices) {
      if (!best || Math.abs(p[0] - targetMs) < Math.abs(best[0] - targetMs)) best = p;
    }
    return best ? best[1] : null;
  };
  const price1m = closestTo(lastTs - 30 * 86400_000);
  const price12m = prices[0][1];
  // The 30-day volatility window, widened to 90 days then the whole
  // series if the recent window is too thin (stale/gappy feeds).
  let windowPrices = prices.filter((p) => p[0] >= lastTs - 30 * 86400_000);
  if (windowPrices.length < 3) windowPrices = prices.filter((p) => p[0] >= lastTs - 90 * 86400_000);
  if (windowPrices.length < 3) windowPrices = prices;

  const mk = (priceAtBuy: number | null, note?: string): HoldingWhatIf | null => {
    if (priceAtBuy == null || priceAtBuy <= 0 || priceUsdNow <= 0) return null;
    const costThen = amount * priceAtBuy;
    const valueNow = amount * priceUsdNow;
    return { costThen, valueNow, gainPct: ((valueNow - costThen) / costThen) * 100, note };
  };
  const yearNote = spanDays < 300 ? `oldest price on record (about ${spanDays} days ago)` : undefined;
  return {
    whatIf1m: mk(price1m),
    whatIf12m: mk(price12m, yearNote),
    volatility: volatilityFromPrices(windowPrices, cgId),
  };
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
    return volatilityFromPrices((chart?.prices ?? []) as [number, number][], tokenId);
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

/**
 * Route order: (1) a user-pasted RPC URL in Settings wins and goes
 * direct, exactly as before; (2) otherwise try the phpflux Helius relay
 * first (key server-side); (3) on ANY relay failure fall back to the
 * public Solana RPC.
 *
 * EXCEPTION — getTokenAccountsByOwner NEVER goes through the relay:
 * the relay caps that method at 10 accounts, and this wallet has ~60 —
 * routing it through the relay silently hid most holdings (verified:
 * relay returned 10 accounts / 6 with a balance vs 58 / 39 direct).
 * The public RPC handles this read-only list call fine, so it goes
 * direct. If the relay cap is ever raised well above real wallet sizes
 * on the server, this bypass can be removed.
 */
async function solanaRpc(method: string, params: any[]): Promise<any> {
  const saved = getSavedRpcUrl();
  const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method, params });
  const post = async (url: string): Promise<any> => {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
    if (!res.ok) {
      throw new Error(`Solana RPC error ${res.status}: ${(await res.text()).slice(0, 200)}`);
    }
    const json = await res.json();
    if (json.error) throw new Error(`Solana RPC error: ${json.error.message}`);
    return json.result;
  };
  if (saved) return post(saved);
  if (method === 'getTokenAccountsByOwner') return post(SOLANA_PUBLIC_RPC);
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const relayRes = await fetch(HELIUS_RELAY, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        signal: ctrl.signal,
      });
      const relayJson = await relayRes.json().catch(() => null);
      if (relayRes.ok && relayJson && !relayJson.error) return relayJson.result;
    } finally {
      clearTimeout(timer);
    }
  } catch (_) {
    // Relay unreachable / timed out: fall through to the public RPC.
  }
  return post(SOLANA_PUBLIC_RPC);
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

export interface WalletLoadResult {
  /** Non-stable holdings, priced, sorted by value. The total shown in the UI is the sum of these only. */
  holdings: WalletHolding[];
  /** Stablecoins found and deliberately hidden (USDC, USDT, …). */
  hiddenStableCount: number;
}

/** 24h change from a token's top GeckoTerminal pool (different host, so it is not rate-limited with CoinGecko). */
async function geckoTerminalPoolChange24h(mint: string): Promise<number | null> {
  try {
    const res = await fetch(`${GECKOTERMINAL_BASE}/networks/solana/tokens/${mint}/pools?page=1`);
    if (!res.ok) return null;
    const json = await res.json();
    const pool = (json?.data ?? [])[0];
    const v = pool?.attributes?.price_change_percentage?.h24;
    const n = typeof v === 'string' ? parseFloat(v) : typeof v === 'number' ? v : NaN;
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}
/**
 * Real wallet holdings from the public Solana RPC + GeckoTerminal prices.
 * Includes native SOL (getBalance) and SPL tokens (getTokenAccountsByOwner).
 * Returns [] for an empty wallet. Throws on a bad address or RPC failure —
 * callers show an honest error, never sample numbers.
 *
 * Stablecoins are filtered out here (see isStablecoin): they carry no
 * what-if and no volatility worth translating, and they must not inflate
 * the wallet total. Every remaining holding gets a CoinGecko id resolved
 * — mint map first (native SOL -> 'solana'), then GeckoTerminal's link,
 * then a live symbol search — so its history, volatility and 24h change
 * can all load.
 */
export async function getWalletHoldingsLive(address: string): Promise<WalletLoadResult> {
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

  if (balances.length === 0) return { holdings: [], hiddenStableCount: 0 };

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

  // Build the raw holding list, then resolve every CoinGecko id and drop
  // the stablecoins. The id resolution runs only for survivors of the
  // mint/symbol/name nets, so no lookup is wasted on a stable.
  const raw = balances.map((b) => {
    const m = meta[b.mint];
    const gtId = m?.coingeckoCoinId ?? null;
    const cg = gtId ? cgPrices[gtId] : undefined;
    const priceUsd = cg?.usd ?? m?.priceUsd ?? 0;
    return {
      mint: b.mint,
      symbol: m?.symbol ?? b.mint.slice(0, 4).toUpperCase(),
      name: m?.name ?? 'Unknown token',
      amount: b.amount,
      priceUsd,
      valueUsd: b.amount * priceUsd,
      change24h: cg?.usd_24h_change ?? null,
      coingeckoId: gtId,
    };
  });

  let hiddenStableCount = 0;
  const priced: WalletHolding[] = [];
  for (const h of raw) {
    // Mint/symbol/name/peg nets need no extra call.
    if (isStablecoin(h)) {
      hiddenStableCount++;
      continue;
    }
    priced.push(h);
  }

  // Resolve CoinGecko ids for the survivors, in small batches so the
  // public tier is not burst-fired.
  for (let i = 0; i < priced.length; i += 4) {
    const batch = priced.slice(i, i + 4);
    await Promise.all(
      batch.map(async (h) => {
        h.coingeckoId = await resolveCoinGeckoId(h.mint, h.symbol, h.coingeckoId);
      }),
    );
    if (i + 4 < priced.length) await new Promise((r) => setTimeout(r, 400));
  }

  // A resolved id may reveal a stable the earlier nets missed (e.g. an
  // obscure dollar token): re-check with the id in hand, and refresh the
  // 24h change from the CoinGecko price for any newly resolved id.
  const finalIds = [...new Set(priced.map((h) => h.coingeckoId).filter((id): id is string => !!id))];
  const missing = finalIds.filter((id) => !(id in cgPrices));
  if (missing.length > 0) {
    try {
      const extra = await coingeckoFetch('/simple/price', {
        ids: missing.join(','),
        vs_currencies: 'usd',
        include_24hr_change: 'true',
      });
      cgPrices = { ...cgPrices, ...extra };
    } catch {
      // Keep the GeckoTerminal price/change already on the holding.
    }
  }

  const holdings = priced
    .filter((h) => {
      if (isStablecoin(h)) {
        hiddenStableCount++;
        return false;
      }
      return true;
    })
    .map((h) => {
      const cg = h.coingeckoId ? cgPrices[h.coingeckoId] : undefined;
      return {
        ...h,
        priceUsd: cg?.usd ?? h.priceUsd,
        valueUsd: h.amount * (cg?.usd ?? h.priceUsd),
        change24h: cg?.usd_24h_change ?? h.change24h,
      };
    })
    .filter((h) => h.valueUsd >= 0.01)
    .sort((a, b) => b.valueUsd - a.valueUsd)
    .slice(0, 25);

  // Some long-tail coins publish no 24h change on CoinGecko: measure
  // today's move another honest way — first the token's top
  // GeckoTerminal pool (a different host, not CoinGecko-rate-limited),
  // then the last two daily closes of the chart the insights use (the
  // call is cached, so it costs no extra request) — but only when the
  // series is fresh, or a stale move would be passed off as today's.
  for (const h of holdings) {
    if (h.change24h != null || !h.coingeckoId) continue;
    try {
      const poolChg = await geckoTerminalPoolChange24h(h.mint);
      if (poolChg != null) {
        h.change24h = poolChg;
        continue;
      }
      const chart = await cached(`mc365-${h.coingeckoId}`, async () =>
        coingeckoFetch(`/coins/${h.coingeckoId}/market_chart`, {
          vs_currency: 'usd',
          days: '365',
          interval: 'daily',
        }),
      );
      const pts: [number, number][] = ((chart as any)?.prices ?? []).filter((p: [number, number]) => p[1] > 0);
      const last = pts[pts.length - 1];
      const prev = pts[pts.length - 2];
      if (last && prev && Date.now() - last[0] < 36 * 3600_000 && prev[1] > 0) {
        h.change24h = ((last[1] - prev[1]) / prev[1]) * 100;
      }
    } catch {
      // No published change and no usable chart — the card says so honestly.
    }
  }

  return { holdings, hiddenStableCount };
}
