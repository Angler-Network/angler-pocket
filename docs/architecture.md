# Architecture

## Components

This is the target design. Built so far: `GET /health` and `POST /rpc`; each endpoint below lands with its issue.

```
 Android phone (Seeker or emulator)                 Our backend                       External
┌──────────────────────────────────┐   HTTPS    ┌──────────────────────────┐    ┌──────────────────┐
│ apps/mobile (Expo, React Native) │ ─────────▶ │ apps/api (Node, Hono)    │ ─▶ │ Coingecko API    │
│  - wallet connect / sign (MWA)   │            │  - /portfolio/:wallet    │    │ (onchain, OHLCV) │
│  - portfolio, token, news        │            │  - /tokens/:mint/...     │    ├──────────────────┤
│  - background task + local push  │            │  - /news, /alerts        │ ─▶ │ Angler API       │
│  - home-screen widget            │            │  - TTL cache, demo mode  │    │ (or fixtures)    │
└──────────────┬───────────────────┘            └────────────┬─────────────┘    ├──────────────────┤
               │ Mobile Wallet Adapter                       └──────────────────▶ │ Solana RPC       │
               ▼                                                                  └──────────────────┘
        Wallet app (Seeker Vault, Phantom, Fake Wallet)
```

- `apps/mobile` holds no API key. It knows one URL, `EXPO_PUBLIC_API_URL`, and talks only to `apps/api`. Its Solana
  reads (balances, `.skr` domain, Seeker Genesis Token) go through `POST /rpc`, which forwards JSON-RPC to
  `SOLANA_RPC_URL`, so the RPC provider URL and its key stay on the backend.
- `apps/api` holds the Coingecko and Angler keys, validates every upstream response with zod, maps it to the
  contract in `packages/shared`, and caches it in memory for `CACHE_TTL_SECONDS` (minutes, not days, per the
  Coingecko terms).
- `packages/shared` holds the zod schemas of the app-to-backend contract. Both sides parse with the same schema.

## Data flow

1. The user connects a wallet through Mobile Wallet Adapter. The app gets the public key only.
2. The app calls `GET /portfolio/:wallet`. The backend reads SPL and Token-2022 balances from Solana RPC, prices
   each mint with the Coingecko onchain token endpoints (network `solana`), and returns holdings, total value and
   24 h change.
3. The token screen calls `GET /tokens/:mint/ohlcv` (Coingecko onchain OHLCV of the top pool) and
   `GET /tokens/:mint/news`. Each news item carries a price reaction: the price at publication (from OHLCV) and the
   price now.
4. A background task on the phone polls `GET /alerts?wallet=...&since=...`. The backend matches new Angler news to
   the coins the wallet holds and returns the matches with the price move since publication. The phone shows a
   local notification. This needs no Firebase project, so a judge's APK works as is. See [alerts](alerts.md).
5. The widget reads the last portfolio snapshot that the app stored and refreshes it on the widget update
   interval.

## After Hours

The headline feature. Issues #30 to #35.

1. Ticker map (#30). Coingecko lists the tokenized stocks in the category `tokenized-stock` and in issuer categories
   such as `xstocks-ecosystem` (131 coins on 8 December, for example `nvidia-xstock`, symbol `nvdax`). The backend
   keeps the coins that have a Solana platform address and derives the underlying ticker from the symbol and name
   structure of each issuer. The map is built from this data, never from a hand list. One ticker can have several
   tokens; the read picks the most liquid one.
2. Market state (#31). The maintained Python package `exchange_calendars` is the calendar source. A committed
   generator script (`uv run --with exchange_calendars`) writes the session open and close times of the exchanges we
   need into a JSON file in `apps/api`. The API reads only that file, so the backend needs no Python at run time. A
   test fails when the generated sessions end within 30 days. A ticker with no suffix is a US listing (XNYS or XNAS
   hours); Angler writes non-US tickers with a Yahoo suffix (`.L`, `.TO`).
3. Feed (#32). `GET /after-hours` takes Angler news items with `equity` entities (`canonical_id` is the ticker),
   keeps those whose ticker maps to a Solana token, and adds: the market state at publication and now, the token's
   move on Solana since the last exchange close and since publication (Coingecko onchain OHLCV of the token's top
   pool), the pool liquidity in USD, and the mint. Demo mode serves the same shape from fixtures that the recorder
   writes in the same run as the other fixtures.
4. App (#33, #34, #35). The After Hours tab is the first tab. Buy and sell build a swap through the backend and sign it
   in the wallet with Mobile Wallet Adapter. The notification and the widget view extend the news alert task and the
   portfolio widget.

Demo mode: when `ANGLER_API_KEY` is empty (or `DEMO_MODE=true`), the backend serves Angler news from fixtures in
`apps/api/fixtures`. One committed script records the fixtures: it picks the tokens from Coingecko data at record
time and records the Angler news, the Coingecko prices and OHLCV, and a sample wallet in the same run. The Coingecko
onchain endpoints answer 401 without a key, so live prices need `COINGECKO_API_KEY` (a free Demo key works); without
one, demo mode serves the recorded Coingecko data.

## Stack

Versions checked on 8 December 2026 with `npm view` and the GitHub releases API.

| Part                 | Choice                                                                               | Why                                                                                                                                                                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Scaffold             | `solana-mobile create` 0.6.0, template `expo-kit-wallet`                             | Required by the track. The template ships MWA connect, sign message, sign transaction and Sign-In, plus SKR domain and Seeker Genesis Token hooks.                                                                                        |
| App runtime          | Expo SDK 58, React Native 0.88, React 19.3, expo-router 58                           | What the template pins. Development build, not Expo Go, because of the native wallet modules.                                                                                                                                             |
| Solana               | `@solana/kit` 8, `@wallet-ui/react-native-kit` 4                                     | From the template. Kit is the current Solana JS SDK; wallet-ui wraps Mobile Wallet Adapter.                                                                                                                                               |
| Styling              | Uniwind 1 (Tailwind CSS 4) and HeroUI Native                                         | From the template. Uniwind is the Tailwind 4 engine for React Native with the NativeWind `className` model. NativeWind 4 needs Tailwind 3; the Angler web apps define their tokens in Tailwind 4 `@theme` CSS, so Uniwind takes them 1:1. |
| Data fetching in app | TanStack Query 5                                                                     | From the template. Cache, retry and refetch on focus.                                                                                                                                                                                     |
| Backend              | Node 24, Hono 5, `@hono/node-server` 2, run with tsx 4                               | Small, typed, fast to start. tsx runs the workspace TypeScript without a build step.                                                                                                                                                      |
| Validation           | zod 4                                                                                | One schema per boundary, shared between app and backend.                                                                                                                                                                                  |
| Workspace            | pnpm 12 workspaces, `nodeLinker: hoisted`                                            | Metro and React Native native modules need a flat `node_modules`.                                                                                                                                                                         |
| Language             | TypeScript 6.0                                                                       | TypeScript 7 is out, but `typescript-eslint` 8 supports `<6.1` and Expo 58 pins 6.0.                                                                                                                                                      |
| Lint and format      | ESLint 9 (`typescript-eslint` strict type-checked, `eslint-config-expo`), Prettier 3 | ESLint 9, the version the template ships with `eslint-config-expo`; ESLint 10 is not tried with it yet.                                                                                                                                   |
| Tests                | Vitest 5                                                                             | Fast, native ESM and TypeScript.                                                                                                                                                                                                          |
| Secrets              | gitleaks 8.30 in lefthook pre-commit and in CI                                       | A leaked key removes the entry.                                                                                                                                                                                                           |

Chart: `victory-native` 42.0.1 on `@shopify/react-native-skia` 2.14.0 (the version Expo SDK 58 pins; `lightweight-charts`
is web only). `victory-native` 44 is the latest, but 43 and later need the renamed `react-native-skia` 2.15.5 or newer,
which Expo SDK 58 does not bundle. 42.x is the newest line that works with the Expo pin. The token screen draws a line
on the close price, not candles, because a line reads better at phone width.

To be decided by the issue that needs them, with the version checked then: the widget library
(`react-native-android-widget`) and the background task module (`expo-background-task`, `expo-notifications` for
local notifications).

## Design

The look comes from Angler News and Angler Terminal: the `--app-*` color tokens (light and dark), the Sora type
face, up and down colors `rgb(38 166 154)` and `rgb(239 83 80)`, and the chart style. They live in
`apps/mobile/src/global.css` as Tailwind 4 theme variables. Components are rebuilt natively; nothing is a web view.
