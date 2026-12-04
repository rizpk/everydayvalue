import { useEffect, useState } from 'react';
import { getTokensLive } from './liveData';
import { getTokens, type TokenInfo } from './mockData';

/**
 * Loads the live token list once per page session (shared promise, so all
 * tabs reuse one CoinGecko call). If the live feed fails, falls back to
 * the bundled sample data — and says so (sample=true) so the UI can label
 * it honestly instead of passing sample numbers off as real.
 */
let sharedPromise: Promise<TokenInfo[]> | null = null;

export function useTokens(): {
  tokens: TokenInfo[] | null;
  loading: boolean;
  sample: boolean;
  error: string | null;
} {
  const [tokens, setTokens] = useState<TokenInfo[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [sample, setSample] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    if (!sharedPromise) {
      sharedPromise = getTokensLive().catch((e) => {
        // Reset so a later retry (e.g. after a refresh) can try again.
        sharedPromise = null;
        throw e;
      });
    }
    sharedPromise
      .then((t) => {
        if (alive) {
          setTokens(t);
          setLoading(false);
        }
      })
      .catch((e: Error) => {
        if (alive) {
          setTokens(getTokens());
          setSample(true);
          setError(e?.message ?? 'Live feed unavailable.');
          setLoading(false);
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  return { tokens, loading, sample, error };
}
