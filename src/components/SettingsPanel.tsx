import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  forgetSavedKeys,
  getSavedCoinGeckoKey,
  getSavedRpcUrl,
  testCoinGeckoKey,
  testRpcUrl,
} from '../liveData';
import { fontSans, useThemeColors, type ThemePalette } from '../theme';
import { Button, Card } from './Primitives';

/**
 * Settings panel (TailSqueeze-style): optional CoinGecko Pro key and
 * Solana RPC URL, pasted by the user in their own browser and stored
 * ONLY in that browser's localStorage. Nothing is baked into the build,
 * nothing is committed, nothing is sent anywhere except the API it
 * belongs to. Each value is validated with one cheap live call before
 * saving. Leave both empty and the app runs on the free public endpoints.
 */
export const SettingsPanel: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const colors = useThemeColors();
  const [cgKey, setCgKey] = useState('');
  const [rpcUrl, setRpcUrl] = useState('');
  const [cgSaved, setCgSaved] = useState(!!getSavedCoinGeckoKey());
  const [rpcSaved, setRpcSaved] = useState(!!getSavedRpcUrl());
  const [cgStatus, setCgStatus] = useState<string | null>(null);
  const [rpcStatus, setRpcStatus] = useState<string | null>(null);
  const [cgBusy, setCgBusy] = useState(false);
  const [rpcBusy, setRpcBusy] = useState(false);

  const saveCg = async () => {
    setCgBusy(true);
    setCgStatus(null);
    const err = await testCoinGeckoKey(cgKey);
    setCgBusy(false);
    if (err) {
      setCgStatus(err);
    } else {
      setCgSaved(true);
      setCgKey('');
      setCgStatus('Saved — key works. CoinGecko calls now use the Pro host.');
    }
  };

  const saveRpc = async () => {
    setRpcBusy(true);
    setRpcStatus(null);
    const err = await testRpcUrl(rpcUrl);
    setRpcBusy(false);
    if (err) {
      setRpcStatus(err);
    } else {
      setRpcSaved(true);
      setRpcUrl('');
      setRpcStatus('Saved — RPC endpoint answers. The wallet view now uses it.');
    }
  };

  const forget = () => {
    forgetSavedKeys();
    setCgSaved(false);
    setRpcSaved(false);
    setCgStatus('Forgotten — both values cleared from this browser. Back to the free public endpoints.');
    setRpcStatus(null);
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.6)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '60px 16px 16px',
        zIndex: 50,
      }}
    >
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        style={{ width: '100%', maxWidth: 560 }}
      >
        <Card style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <div>
              <h2 style={{ fontSize: 19, fontWeight: 800, margin: '0 0 6px', color: colors.textPrimary, fontFamily: fontSans }}>
                Settings — optional API keys
              </h2>
              <p style={{ fontSize: 13.5, color: colors.textSecondary, margin: 0, lineHeight: 1.6 }}>
                The app works with no keys at all, on the free public CoinGecko API and the public Solana RPC.
                These fields are only for higher rate limits. Anything you paste here stays in{' '}
                <strong style={{ color: colors.textPrimary }}>this browser only</strong> (localStorage) — it is
                never sent to any server except the API it belongs to, never baked into the app, and never
                uploaded anywhere.
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="Close settings"
              style={{
                background: 'transparent',
                border: `1.5px solid ${colors.border}`,
                color: colors.textSecondary,
                borderRadius: 8,
                width: 32,
                height: 32,
                fontSize: 16,
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              ×
            </button>
          </div>

          <div style={{ marginTop: 20 }}>
            <label style={labelStyle(colors)}>CoinGecko Pro API key</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                type="password"
                value={cgKey}
                onChange={(e) => setCgKey(e.target.value)}
                placeholder={cgSaved ? 'A key is already saved in this browser' : 'Paste your CoinGecko Pro key'}
                autoComplete="off"
                style={inputStyle(colors)}
              />
              <Button onClick={saveCg} disabled={cgBusy || !cgKey.trim()}>
                {cgBusy ? 'Testing…' : cgSaved ? 'Replace & test' : 'Save & test'}
              </Button>
            </div>
            {cgSaved && (
              <div style={savedStyle(colors)}>✓ A CoinGecko Pro key is saved in this browser — calls use the Pro host.</div>
            )}
            {cgStatus && <div style={cgStatus.startsWith('Saved') ? savedStyle(colors) : errorStyle(colors)}>{cgStatus}</div>}
          </div>

          <div style={{ marginTop: 20 }}>
            <label style={labelStyle(colors)}>Solana RPC URL (Helius, with its own key)</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                type="password"
                value={rpcUrl}
                onChange={(e) => setRpcUrl(e.target.value)}
                placeholder={rpcSaved ? 'An RPC URL is already saved in this browser' : 'https://mainnet.helius-rpc.com/?api-key=…'}
                autoComplete="off"
                style={inputStyle(colors)}
              />
              <Button onClick={saveRpc} disabled={rpcBusy || !rpcUrl.trim()}>
                {rpcBusy ? 'Testing…' : rpcSaved ? 'Replace & test' : 'Save & test'}
              </Button>
            </div>
            {rpcSaved && (
              <div style={savedStyle(colors)}>✓ A custom RPC URL is saved in this browser — the wallet view uses it.</div>
            )}
            {rpcStatus && <div style={rpcStatus.startsWith('Saved') ? savedStyle(colors) : errorStyle(colors)}>{rpcStatus}</div>}
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 24, flexWrap: 'wrap' }}>
            <Button variant="secondary" onClick={forget}>
              Forget saved keys
            </Button>
            <Button variant="secondary" onClick={onClose}>
              Done
            </Button>
          </div>
        </Card>
      </motion.div>
    </div>
  );
};

const labelStyle = (colors: ThemePalette): React.CSSProperties => ({
  display: 'block',
  fontSize: 12.5,
  color: colors.textMuted,
  marginBottom: 8,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.03em',
});

const inputStyle = (colors: ThemePalette): React.CSSProperties => ({
  flex: 1,
  minWidth: 220,
  background: colors.bgElevated,
  border: `1.5px solid ${colors.border}`,
  borderRadius: 10,
  padding: '11px 14px',
  color: colors.textPrimary,
  fontSize: 14,
  fontFamily: fontSans,
});

const savedStyle = (colors: ThemePalette): React.CSSProperties => ({
  fontSize: 13,
  color: colors.accent,
  marginTop: 8,
  lineHeight: 1.5,
});

const errorStyle = (colors: ThemePalette): React.CSSProperties => ({
  fontSize: 13,
  color: colors.negative,
  marginTop: 8,
  lineHeight: 1.5,
});
