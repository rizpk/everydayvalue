/*
 * Search any crypto by name — debounced live CoinGecko /search, with a
 * dropdown of results. Selecting a coin loads its real live data
 * (price, 24h change, sparkline) and hands the full TokenInfo to the
 * parent tab. No key needed; honest loading / "no coin found" states.
 */

import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchTokenLive, searchCoins, type CoinSearchResult } from '../liveData';
import type { TokenInfo } from '../mockData';
import { fontSans, useThemeColors } from '../theme';

export const CoinSearch: React.FC<{
  onSelect: (token: TokenInfo) => void;
  placeholder?: string;
  excludeIds?: string[];
}> = ({ onSelect, placeholder = 'Search any coin by name…', excludeIds = [] }) => {
  const colors = useThemeColors();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CoinSearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [loadingCoin, setLoadingCoin] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const runSearch = (q: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (q.trim().length < 2) {
      setResults([]);
      setSearching(false);
      setSearched(false);
      setOpen(false);
      return;
    }
    setSearching(true);
    setOpen(true);
    debounceRef.current = setTimeout(() => {
      searchCoins(q)
        .then((r) => {
          setResults(r.filter((c) => !excludeIds.includes(c.id)));
          setSearching(false);
          setSearched(true);
        })
        .catch(() => {
          setResults([]);
          setSearching(false);
          setSearched(true);
          setError('Search is unavailable right now — check your connection and try again.');
        });
    }, 350);
  };

  const pick = async (r: CoinSearchResult) => {
    setLoadingCoin(r.id);
    setError(null);
    try {
      const token = await fetchTokenLive(r.id);
      if (!token) {
        setError(`Couldn't load live data for ${r.name} right now. Try again in a moment.`);
        return;
      }
      setQuery('');
      setResults([]);
      setOpen(false);
      setSearched(false);
      onSelect(token);
    } catch {
      setError(`Couldn't load live data for ${r.name} right now. Try again in a moment.`);
    } finally {
      setLoadingCoin(null);
    }
  };

  return (
    <div ref={boxRef} style={{ position: 'relative', marginBottom: 18 }}>
      <input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setError(null);
          runSearch(e.target.value);
        }}
        onFocus={() => {
          if (results.length > 0 || searching) setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
        }}
        placeholder={placeholder}
        aria-label="Search any coin by name"
        style={{
          width: '100%',
          boxSizing: 'border-box',
          background: colors.bgElevated,
          border: `1.5px solid ${colors.border}`,
          borderRadius: 12,
          padding: '12px 14px',
          color: colors.textPrimary,
          fontSize: 14.5,
          fontFamily: fontSans,
          outline: 'none',
        }}
      />
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            style={{
              position: 'absolute',
              top: 'calc(100% + 6px)',
              left: 0,
              right: 0,
              background: colors.bgElevated,
              border: `1px solid ${colors.border}`,
              borderRadius: 12,
              boxShadow: '0 16px 40px -12px rgba(0,0,0,0.7)',
              zIndex: 20,
              overflow: 'hidden',
              maxHeight: 280,
              overflowY: 'auto',
            }}
          >
            {searching ? (
              <div style={{ padding: '12px 14px', fontSize: 13.5, color: colors.textSecondary }}>
                Searching CoinGecko…
              </div>
            ) : searched && results.length === 0 ? (
              <div style={{ padding: '12px 14px', fontSize: 13.5, color: colors.textSecondary }}>
                No coin found for “{query}”. Check the spelling and try again.
              </div>
            ) : (
              results.map((r) => (
                <button
                  key={r.id}
                  onClick={() => void pick(r)}
                  disabled={loadingCoin != null}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    width: '100%',
                    background: 'transparent',
                    border: 'none',
                    borderBottom: `1px solid ${colors.borderSoft}`,
                    padding: '11px 14px',
                    color: colors.textPrimary,
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontFamily: fontSans,
                  }}
                >
                  <span>
                    {r.name} <span style={{ color: colors.textMuted }}>({r.symbol})</span>
                  </span>
                  <span style={{ fontSize: 12, color: colors.textMuted }}>
                    {loadingCoin === r.id ? 'Loading…' : r.marketCapRank ? `Rank #${r.marketCapRank}` : ''}
                  </span>
                </button>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>
      {error && (
        <div style={{ fontSize: 13, color: colors.negative, marginTop: 8, lineHeight: 1.5 }}>{error}</div>
      )}
    </div>
  );
};
