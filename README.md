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
  move means in plain terms.
- **What if I'd bought** — a historical what-if calculator, honest about
  both gains and losses.
- **How wild is it** — plain-language volatility ratings compared to
  something familiar, instead of a scary-looking number.
- **Long-tail spotlight** — a daily rotating pick of a token outside the
  top 100 that moved a lot, with an honest plain-English reason why. Never
  a buy signal.
- **My wallet** — paste a Solana wallet address, get the same
  plain-language treatment applied to real holdings.

## Running locally

```bash
npm install
cp .env.example .env
# edit .env and add your own CoinGecko Pro API key + Solana RPC URL
npm run dev
```

Then open the printed local URL (usually http://localhost:5173).

By default the app runs on **mock data** (`src/mockData.ts`) so it works
immediately with no setup. To use live data, open each view component in
`src/components/` and swap its import from `../mockData` to `../liveData` —
the function names match (with a `Live` suffix), so no other code changes
are needed. See `src/liveData.ts` for the real CoinGecko Pro API and Solana
RPC implementations.

## Building for production

```bash
npm run build
```

Output goes to `dist/` as a static site you can deploy anywhere (GitHub
Pages, Netlify, Vercel, S3, etc). Remember to set your environment
variables in your hosting provider's dashboard if you deploy with live
data enabled — `.env` itself is never deployed or committed.

## Keeping your API keys safe

**Never commit a real API key.** This project is already set up so you
don't have to think about it:

- `.env` holds your real keys and is listed in `.gitignore` — git will
  never pick it up.
- `.env.example` is the committed template, with placeholder values only,
  so anyone cloning the repo (including hackathon judges) knows what to
  set up.
- `src/liveData.ts` reads keys only from `import.meta.env.*` — there is no
  hardcoded key anywhere in the source.

Before you `git init` / `git add .`, double check `git status` doesn't
list `.env` as a tracked file. If you ever suspect a key leaked (e.g. you
pasted it somewhere public), rotate/regenerate it immediately.

**Your real keys (filled in separately, not in this zip):** CoinGecko Pro
API key and Helius Solana RPC URL. Create your own local `.env` from
`.env.example` and paste them in — they were never written into this
downloadable copy.

## Project structure

- `src/mockData.ts` — default data layer; realistic placeholder data
  shaped exactly like the real API responses.
- `src/liveData.ts` — real CoinGecko Pro API + Solana RPC implementations
  of the same functions, reading keys from environment variables.
- `src/theme.ts` — shared design tokens and formatters.
- `src/components/` — all five screens and shared UI building blocks.
- `src/App.tsx` — tab navigation and page shell.

## Attribution & compliance (per the hackathon rules)

- Data by CoinGecko API — attribution is shown in this README; add a
  visible "Data by CoinGecko API" credit in the UI footer before
  submitting, per the [attribution guide](https://brand.coingecko.com/resources/attribution-guide).
- No API keys are committed in this repository.
- This is an original build, not a re-skin of any CoinGecko/Superteam
  reference recipe.
