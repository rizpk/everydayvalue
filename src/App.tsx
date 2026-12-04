import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { THEME_ORDER, THEMES, ThemeContext, loadTheme, saveTheme, useTheme, useThemeColors, type ThemeId } from './theme';
import { fontSans } from './theme';
import { HomeView } from './components/HomeView';
import { WhatIfView } from './components/WhatIfView';
import { VolatilityView } from './components/VolatilityView';
import { SpotlightView } from './components/SpotlightView';
import { WalletView } from './components/WalletView';
import { SettingsPanel } from './components/SettingsPanel';

type Tab = 'home' | 'whatif' | 'volatility' | 'spotlight' | 'wallet';

const tabs: { id: Tab; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'whatif', label: 'What if I\u2019d bought' },
    { id: 'volatility', label: 'How wild is it' },
    { id: 'spotlight', label: 'Long-tail spotlight' },
    { id: 'wallet', label: 'My wallet' },
];

/** Theme switcher: three gradient swatches. The banner, buttons and
 *  active tab follow the chosen theme everywhere in the app. */
const ThemeSwitcher: React.FC = () => {
    const { theme, setTheme } = useTheme();
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }} title="Theme — the banner follows this color">
            {THEME_ORDER.map((id) => {
                const def = THEMES[id];
                const active = theme === id;
                return (
                    <motion.button
                        key={id}
                        onClick={() => setTheme(id)}
                        whileTap={{ scale: 0.9 }}
                        title={def.label}
                        aria-label={`Theme: ${def.label}`}
                        style={{
                            width: 30,
                            height: 30,
                            borderRadius: '50%',
                            border: active ? '2px solid #ffffff' : '2px solid transparent',
                            outline: active ? `2px solid ${def.accent}` : 'none',
                            outlineOffset: 1,
                            background: def.swatch,
                            cursor: 'pointer',
                            padding: 0,
                        }}
                    />
                );
            })}
        </div>
    );
};

const AppShell: React.FC = () => {
    const colors = useThemeColors();
    const [tab, setTab] = useState<Tab>('home');
    const [showSettings, setShowSettings] = useState(false);

    const renderTab = () => {
        if (tab === 'home') return <HomeView />;
        if (tab === 'whatif') return <WhatIfView />;
        if (tab === 'volatility') return <VolatilityView />;
        if (tab === 'spotlight') return <SpotlightView />;
        return <WalletView />;
    };

    return (
        <div style={{ minHeight: '100vh', background: colors.bg, fontFamily: fontSans, color: colors.textPrimary }}>
            <header
                style={{
                    borderBottom: `1px solid ${colors.border}`,
                    padding: '16px 24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 12,
                    background: colors.bgElevated,
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <motion.svg
                        width="26"
                        height="26"
                        viewBox="0 0 24 24"
                        fill="none"
                        initial={{ rotate: -10, scale: 0.8, opacity: 0 }}
                        animate={{ rotate: 0, scale: 1, opacity: 1 }}
                        transition={{ duration: 0.4, ease: 'easeOut' }}
                    >
                        <circle cx="12" cy="12" r="9" stroke={colors.accent} strokeWidth="2.5" />
                        <path d="M8 12h8M12 8v8" stroke={colors.coral} strokeWidth="2.5" strokeLinecap="round" />
                    </motion.svg>
                    <span style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.01em' }}>EverydayValue</span>
                </div>
                <nav style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                    {tabs.map((t) => {
                        const active = tab === t.id;
                        return (
                            <motion.button
                                key={t.id}
                                onClick={() => setTab(t.id)}
                                whileTap={{ scale: 0.96 }}
                                style={{
                                    background: active ? colors.accentSoft : 'transparent',
                                    border: 'none',
                                    color: active ? colors.accent : colors.textSecondary,
                                    borderRadius: 10,
                                    padding: '8px 14px',
                                    fontSize: 13.5,
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                }}
                            >
                                {t.label}
                            </motion.button>
                        );
                    })}
                    <ThemeSwitcher />
                    <motion.button
                        onClick={() => setShowSettings(true)}
                        whileTap={{ scale: 0.96 }}
                        title="Optional API keys — stored in this browser only"
                        style={{
                            background: 'transparent',
                            border: `1.5px solid ${colors.border}`,
                            color: colors.textSecondary,
                            borderRadius: 10,
                            padding: '7px 12px',
                            fontSize: 13.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                            marginLeft: 6,
                        }}
                    >
                        Settings
                    </motion.button>
                </nav>
            </header>
            {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}
            <main style={{ padding: '24px', maxWidth: 1040, margin: '0 auto' }}>
                <AnimatePresence mode="wait">
                    <motion.div
                        key={tab}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.25, ease: 'easeOut' }}
                    >
                        {renderTab()}
                    </motion.div>
                </AnimatePresence>
            </main>
            <footer
                style={{
                    borderTop: `1px solid ${colors.border}`,
                    padding: '18px 24px 26px',
                    textAlign: 'center',
                    fontSize: 12.5,
                    color: colors.textMuted,
                    lineHeight: 1.7,
                }}
            >
                <div>
                    Data by{' '}
                    <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer" style={{ color: colors.accent, textDecoration: 'none', fontWeight: 700 }}>
                        CoinGecko API
                    </a>
                    {' '}· Wallet balances from the Solana network, token prices by{' '}
                    <a href="https://www.geckoterminal.com/" target="_blank" rel="noreferrer" style={{ color: colors.accent, textDecoration: 'none', fontWeight: 700 }}>
                        GeckoTerminal
                    </a>
                    . Prices are live market data — not advice, and never a signal to buy.
                </div>
                <div style={{ marginTop: 4 }}>
                    EverydayValue translates market moves into plain language. Past performance never predicts
                    what happens next.
                </div>
            </footer>
        </div>
    );
};

export const App = () => {
    const [theme, setThemeState] = useState<ThemeId>(() => loadTheme());
    const setTheme = (t: ThemeId) => {
        setThemeState(t);
        saveTheme(t);
    };
    return (
        <ThemeContext.Provider value={{ theme, setTheme, colors: THEMES[theme] }}>
            <AppShell />
        </ThemeContext.Provider>
    );
};

export default App;
