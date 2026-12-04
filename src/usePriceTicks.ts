/*
 * Live price tick poller — the exchange-tape feel.
 *
 * Polls the lightweight CoinGecko /simple/price endpoint every ~5s
 * (one small call for many coins — ~12 calls/min, inside the public
 * free-tier limit; the heavy /coins/markets call stays behind the 60s
 * cache in liveData). Every time a price changes, the poller records a
 * tick (up/down + timestamp) and extends that coin's sparkline with the
 * new price, so the 24h change and sparkline move with the tick.
 *
 * Guards: on any 429 / rate-limit response the interval doubles (up to
 * 60s) and the snapshot flags feedPaused, so the UI can show a small
 * "live feed paused — retrying" note while keeping the last live
 * values. Polling pauses while the tab is hidden and resumes on focus.
 * Heavy data (history, volatility, spotlight) stays on the slower 60s
 * cache and is never part of the tick.
 *
 * Ticks are NEVER raised on the first load: the first poll only sets
 * the baseline. A tick is recorded only when a new price differs from
 * a previously seen one.
 */

import { useEffect, useSyncExternalStore } from 'react';
import { getSimplePricesLive } from './liveData';

export interface TickInfo {
  dir: 'up' | 'down';
  at: number;
}

export interface TickSnapshot {
  prices: Record<string, { priceUsd: number; change24h: number | null }>;
  ticks: Record<string, TickInfo>;
  spark: Record<string, number[]>;
  /** True while the feed is backed off after a rate-limit response. */
  feedPaused: boolean;
  version: number;
}

const BASE_POLL_MS = 5_000;
const MAX_POLL_MS = 60_000;
const SPARK_MAX = 40;

let trackedIds = new Set<string>();
let baseline: Record<string, number> = {};
let snapshot: TickSnapshot = { prices: {}, ticks: {}, spark: {}, feedPaused: false, version: 0 };
let listeners = new Set<() => void>();
let timeoutId: ReturnType<typeof setTimeout> | null = null;
let currentInterval = BASE_POLL_MS;
let polling = false;

function emit(next: TickSnapshot): void {
  snapshot = next;
  listeners.forEach((l) => l());
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function getSnapshot(): TickSnapshot {
  return snapshot;
}

function schedule(): void {
  if (timeoutId != null) clearTimeout(timeoutId);
  if (typeof document !== 'undefined' && document.hidden) return;
  timeoutId = setTimeout(tick, currentInterval);
}

async function poll(): Promise<void> {
  if (polling || trackedIds.size === 0) return;
  polling = true;
  try {
    const fresh = await getSimplePricesLive([...trackedIds]);
    const nextPrices = { ...snapshot.prices };
    const nextTicks = { ...snapshot.ticks };
    const nextSpark = { ...snapshot.spark };
    let changed = false;
    for (const [id, v] of Object.entries(fresh)) {
      const prev = baseline[id];
      nextPrices[id] = v;
      if (prev != null && v.priceUsd !== prev) {
        nextTicks[id] = { dir: v.priceUsd > prev ? 'up' : 'down', at: Date.now() };
        changed = true;
        const spark = nextSpark[id] ? [...nextSpark[id], v.priceUsd] : [v.priceUsd];
        nextSpark[id] = spark.slice(-SPARK_MAX);
      }
      baseline[id] = v.priceUsd;
      if (nextPrices[id] !== snapshot.prices[id]) changed = true;
    }
    // A good poll clears any earlier backoff.
    const wasPaused = snapshot.feedPaused || currentInterval !== BASE_POLL_MS;
    if (wasPaused) currentInterval = BASE_POLL_MS;
    if (changed || wasPaused) {
      emit({
        prices: nextPrices,
        ticks: nextTicks,
        spark: nextSpark,
        feedPaused: false,
        version: snapshot.version + 1,
      });
    }
  } catch (e: any) {
    const msg = String(e?.message ?? '');
    if (msg.includes('429')) {
      // Rate-limited: double the interval (cap 60s) and flag it so the
      // UI shows "live feed paused — retrying". Last live values stay.
      currentInterval = Math.min(currentInterval * 2, MAX_POLL_MS);
      if (!snapshot.feedPaused) {
        emit({ ...snapshot, feedPaused: true, version: snapshot.version + 1 });
      }
    }
    // Any other tick failure is silent — last good prices stay on
    // screen and the next poll retries. Never show an error for a
    // background tick.
  } finally {
    polling = false;
  }
}

async function tick(): Promise<void> {
  await poll();
  schedule();
}

function ensurePoller(): void {
  if (timeoutId != null) return;
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibility);
  }
  void tick();
}

function onVisibility(): void {
  if (typeof document === 'undefined') return;
  if (document.hidden) {
    if (timeoutId != null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
  } else {
    // Tab is visible again — refresh right away, then resume the rhythm.
    timeoutId = null;
    void tick();
  }
}

/** Register coin ids to tick-track, and seed their sparklines. */
export function registerTickIds(ids: string[], seedSpark?: Record<string, number[]>): void {
  let added = false;
  for (const id of ids) {
    if (!trackedIds.has(id)) {
      trackedIds.add(id);
      added = true;
    }
  }
  if (seedSpark) {
    const nextSpark = { ...snapshot.spark };
    let sparkChanged = false;
    for (const [id, points] of Object.entries(seedSpark)) {
      if (points.length > 0 && !nextSpark[id]) {
        nextSpark[id] = points.slice(-SPARK_MAX);
        sparkChanged = true;
      }
    }
    if (sparkChanged) emit({ ...snapshot, spark: nextSpark, version: snapshot.version + 1 });
  }
  if (added) ensurePoller();
}

export function getTick(snap: TickSnapshot, id: string): TickInfo | undefined {
  return snap.ticks[id];
}

/** Merge tick prices/changes/sparklines into a token list for display. */
export function applyTicks<T extends { id: string; priceUsd: number; change24h: number; sparkline: number[] }>(
  tokens: T[],
  snap: TickSnapshot,
): T[] {
  return tokens.map((t) => {
    const p = snap.prices[t.id];
    if (!p) return t;
    return {
      ...t,
      priceUsd: p.priceUsd,
      change24h: p.change24h ?? t.change24h,
      sparkline: snap.spark[t.id] ?? t.sparkline,
    };
  });
}

/**
 * Subscribe this view to live ticks for `ids`. `seedSpark` maps coin id
 * to its markets sparkline so the tick can extend it. Returns the shared
 * snapshot (prices, ticks, sparklines).
 */
export function usePriceTicks(ids: string[], seedSpark?: Record<string, number[]>): TickSnapshot {
  const idsKey = [...ids].sort().join(',');
  useEffect(() => {
    registerTickIds(idsKey ? idsKey.split(',') : []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey]);
  useEffect(() => {
    if (seedSpark) registerTickIds([], seedSpark);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(Object.keys(seedSpark ?? {}).sort())]);
  return useSyncExternalStore(subscribe, getSnapshot);
}
