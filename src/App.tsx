import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { colors, fontSans } from './theme';
import { HomeView } from './components/HomeView';
import { WhatIfView } from './components/WhatIfView';
import { VolatilityView } from './components/VolatilityView';
import { SpotlightView } from './components/SpotlightView';
import { WalletView } from './components/WalletView';

type Tab = 'home' | 'whatif' | 'volatility' | 'spotlight' | 'wallet';

const tabs: { id: Tab; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'whatif', label: 'What if I\u2019d bought' },
    { id: 'volatility', label: 'How wild is it' },
    { id: 'spotlight', label: 'Long-tail spotlight' },
    { id: 'wallet', label: 'My wallet' },
];

export const App = () => {
    const [tab, setTab] = useState<Tab>('home');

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
                <nav style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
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
                </nav>
            </header>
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
        </div>
    );
};

export default App;
