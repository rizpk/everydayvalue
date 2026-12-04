# EverydayValue

A plain-language market translator for non-technical crypto users. Built for
the CoinGecko API x Superteam **Long Tail** hackathon — Analytics, Data &
Media track.

Translates Solana token price moves and historical performance into
relatable purchasing-power language, so someone with no trading background
understands what a number actually means — "your $50 buys 12% more today,"
not a raw percentage.

Data by [CoinGecko API](https://www.coingecko.com/en/api).

## Screens

- **Home** — pick a token and a relatable spend amount, see what today's
  move means in plain terms. Live prices from CoinGecko. Search any coin
  by name, or tap a Top coins card (BTC, ETH, SOL, JUP, PYTH) to switch
  the banner to it.
- **What if I'd bought** — a historical what-if calculator using the real
  price from that date, honest about both gains and losses. Search any
  coin by name.
- **How wild is it** — plain-language volatility ratings computed from
  each token's real 30-day daily prices, compared to something familiar,
  instead of a scary-looking number. Search any coin by name.
- **Long-tail spotlight** — the biggest 24h mover outside the top 100
  from the live CoinGecko markets list, with a plain-English reason built
  from its real numbers (move, volume, rank). Never a buy signal.
- **My wallet** — paste a Solana wallet address, get the same
  plain-language treatment applied to real on-chain holdings (public
  Solana RPC + GeckoTerminal prices). Read-only, no signing. Every
  holding gets its own card answering three questions: "What if I'd
  bought?" (what your holding would have cost a month / a year ago),
  "How wild is it?" (its real 30-day volatility tier), and "What does
  today's move mean to you?" (today's $ change on your holding, in
  plain language). Search any coin to check one you don't hold yet.

## Themes

Three themes, switchable from the header (saved in your browser):
**Purple Pink** (default — purple-to-pink gradient banner), **Teal**
(the original), and **Sunset** (amber-to-orange). In every theme the
big plain-language banner takes that theme's color, and the buttons,
accents and active tab follow it.

## Live prices tick every few seconds

Prices update on a ~5s poll of the lightweight CoinGecko
`/simple/price` endpoint (one small call for all visible coins). When
a price ticks up it flashes green, when it ticks down it flashes red,
and the 24h change, sparkline and banner re-compute with it. The first
load never flashes — only real changes after load do. If the public
API rate-limits (HTTP 429) the poll backs off (doubling up to 60s),
pauses while the tab is hidden, and shows a small "live feed paused —
retrying" note while keeping the last live prices. Heavy data
(history, volatility, spotlight) stays on the slower 60s cache.

## Live data is the default — no keys required

Every screen loads live data out of the box, using free keyless public
endpoints:

- **CoinGecko public API** (`api.coingecko.com/api/v3`) — prices, 24h/7d/30d
  changes, sparklines, historical prices, 30-day charts, top-250 markets.
- **Solana public RPC** (`api.mainnet-beta.solana.com`) — wallet balances
  and token accounts.
- **GeckoTerminal public API** — token prices by mint address for the
  wallet view.

No API key is needed to run, build, or deploy the app. If a live feed
fails, the app says so on screen instead of inventing numbers; a few views
fall back to clearly labelled sample data ("Showing sample data — the live
feed is unavailable") and never pass sample numbers off as real.

## Running locally

```bash
npm install
npm run dev
```

Then open the printed local URL (usually http://localhost:5173).

## Optional: higher limits with your own keys

If you have a CoinGecko Pro key and/or a Helius RPC URL and want higher
rate limits, open **Settings** in the app header and paste them there.
Each value is tested with one cheap live call before it is saved, and it
is stored ONLY in your browser's localStorage — never in the code, never
in the repo, never baked into the shipped app. A "Forget saved keys"
button clears them again.

With a Pro key saved, CoinGecko calls switch to the Pro host
(`pro-api.coingecko.com`) with the `x-cg-pro-api-key` header; with a
custom RPC URL saved, the wallet view uses that endpoint instead of the
public one. Without them, everything still works on the public endpoints.

There is deliberately no `.env` support for keys in this project:
build-time environment variables end up readable in the shipped
JavaScript bundle, which would leak the key to anyone who opens the
deployed site.

## Building for production

```bash
npm run build
```

Output goes to `dist/` as a static site you can deploy anywhere (GitHub
Pages, Netlify, Vercel, S3, etc). Nothing secret is needed at deploy
time — optional keys are pasted by each user in the app's own Settings
panel, in their own browser.

## Keeping your API keys safe

**Never commit a real API key — and never bake one into a build.**
This project is set up so you don't have to think about it:

- There is no `.env` file and no build-time key variable anywhere in
  this repo. Keys are entered at runtime, in the app's Settings panel,
  and stored only in that user's browser localStorage.
- `src/liveData.ts` reads saved keys only from localStorage, and sends
  each one only to the API it belongs to. There is no hardcoded key
  anywhere in the source.
- Settings validates each key with one cheap live call before saving it,
  and a "Forget saved keys" button wipes them from the browser.

If you ever suspect a key leaked (e.g. you pasted it somewhere public),
rotate/regenerate it immediately — in the CoinGecko dashboard or the
Helius dashboard, then paste the new one in Settings.

## Project structure

- `src/liveData.ts` — live data layer (CoinGecko public API by default,
  Pro host + Solana RPC optional via `.env`). All functions are async.
- `src/mockData.ts` — sample data, used ONLY as a clearly labelled
  fallback when a live feed fails. Never shown as real.
- `src/useTokens.ts` — shared hook that loads the live token list once
  and shares it across tabs, with the labelled sample fallback.
- `src/theme.ts` — shared design tokens and formatters.
- `src/components/` — all five screens and shared UI building blocks
  (including `DataNotice`, the honest loading/sample banner).
- `src/App.tsx` — tab navigation, page shell, and the footer with the
  "Data by CoinGecko API" credit.

## Attribution & compliance (per the hackathon rules)

- Data by CoinGecko API — attribution is shown in this README and in the
  app's footer on every screen, per the
  [attribution guide](https://brand.coingecko.com/resources/attribution-guide).
- No API keys are committed in this repository.
- This is an original build, not a re-skin of any CoinGecko/Superteam
  reference recipe.
