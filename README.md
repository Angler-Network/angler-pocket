# Angler Pocket

When the stock market is closed, the chain is not. Angler Pocket is a native Android app for Solana Seeker.

> Built for the [Long Tail hackathon](https://superteam.fun/earn/hackathon/long-tail) (Coingecko API x Superteam), Seeker Mobile Apps track. Work in progress: this section describes the target product, and "Features" lists what works now.

**After Hours.** News about Nvidia breaks on a Saturday. Nasdaq is closed, so there is no regular-session price to react. On Solana, the tokenized Nvidia stock trades all weekend. Angler Pocket shows the news and that the market is closed. It shows what the tokenized stock did on Solana since the last close and since the article, and how deep its liquidity is. You can buy or sell it from your wallet. You get a notification for the stocks you follow or hold. A home-screen widget shows "market closed: what the chain says".

**Your wallet.** Connect your Solana wallet once. See what your tokens are worth and what moved them, and read the news about them. Get a notification when news about a token you hold breaks, with the price reaction next to it.

## Features

To be written as features land.

## How Coingecko API is used

Coingecko data is the core of the app. The backend (`apps/api`) calls it with our key; the app never does. Every
screen that shows Coingecko data says "Powered by CoinGecko API" and links to coingecko.com.

| What the user sees                                                                                      | Coingecko endpoint                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Which tokens on Solana are tokenized stocks, and for which ticker                                       | `/coins/markets?category=…` for the tokenized-stock categories (`tokenized-stock`, `xstocks-ecosystem` and the other issuer categories), `/coins/list?include_platform=true` for the Solana mint of each coin |
| The price, 24 h change and liquidity of a token, and of each wallet holding                             | `/onchain/networks/solana/tokens/multi/{mints}` and `/onchain/simple/networks/solana/token_price/{mints}`                                                                                                     |
| The move on Solana since the exchange closed, since an article and since an earnings release; the chart | `/onchain/networks/solana/pools/{top pool}/ohlcv/{minute,hour,day}`                                                                                                                                           |
| The sample wallet of demo mode, picked from data                                                        | `/onchain/networks/solana/tokens/{mint}/top_holders`                                                                                                                                                          |

The ticker map is built from these categories at run time and kept in memory for minutes, never written down: on
8 December 2026 the four tokenized-stock categories had 2,042 coins, of which 614 have a Solana mint and map to 490
US tickers. Prices are cached for one minute. The recorded fixtures of demo mode come from one committed script
(`pnpm --filter @angler-pocket/api record-fixtures`) that picks every token from Coingecko data.

The tokenized stocks are Token-2022 mints with a scaled UI amount, so the onchain pool price is per raw unit. The
backend reads the multiplier of each mint from the chain and shows the price of one UI token (the onchain price divided
by the multiplier at the instant of that price, candle by candle), so a split is not a move. The app shows the
multiplier and the onchain price next to it when the multiplier is not 1; see
[docs/scaled-ui-amount.md](docs/scaled-ui-amount.md). The "since the close" move starts from the price of the token on
Solana at the close. The app shows no exchange close price: no source with terms that allow showing it was found,
and our own Angler API has none.

## How Solana Mobile is used

The app was scaffolded with `npx solana-mobile@latest create` from the official `expo-kit-wallet` template.

- **Mobile Wallet Adapter**: connect, Sign-In With Solana, and sign-and-send of a buy or a sell of a tokenized stock.
  The app checks that the fee payer of the transaction is the connected wallet before the wallet sees it. It works
  with Seeker's wallet, Phantom and the Solana Mobile Fake Wallet.
- **Seeker**: the wallet's primary `.skr` name and the Seeker Genesis Token badge on the portfolio, and SKR always
  shown in the portfolio.
- **Android native**: two home-screen widgets (Portfolio, and After Hours: "market closed: what the chain says"), and
  notifications with Buy and Sell actions that open the prepared swap.
- **Solana**: wallet balances (SPL and Token-2022) through our backend's RPC proxy, so no RPC key is in the app.
- **On a real device**: what an emulator cannot show (the Seeker wallet, `.skr` and the badge, notifications in the background, the widgets, the backend of the APK) is in [docs/device-checklist.md](docs/device-checklist.md).

## What is new in this repository

The code in this repository was written from 8 December 2026 for the hackathon, except the parts listed below.

Reused from our existing Angler apps:

- News data comes from the Angler API, our existing crypto and finance news product, used as an external data source.
- The visual design is ported from our Angler News and Angler Terminal web apps: the `--app-*` color tokens (light and dark theme), the up and down colors, the radius scale, the Sora type face and the Angler logo mark, which became the app icon and splash. The tokens live in `apps/mobile/src/global.css`. The components are rebuilt natively; no web code or view came along.
- The recipe that makes a swap transaction one that Phantom and Seeker sign and send (Jupiter Swap V2 without the JupiterZ market makers, simulation on our RPC, explicit compute and loaded-accounts limits sized from it, a priority fee from the recent fees) is ported from the Angler Terminal (`lib/solana/simulate-server.ts`, `lib/venues/titan/server.ts` and `docs/venues/jupiter.md`). It is rewritten here in TypeScript on `@solana/kit` for this backend: `apps/api/src/swap/wallet-transaction.ts`.
- To be completed with every other reused part as it is added.

## Third-party services

- **Coingecko API**: prices, onchain data and charts. See "How Coingecko API is used".
- **Jupiter, Metis Swap API** (Powered by Jupiter): the quote and the transaction of a buy or a sell of a tokenized stock. Our backend asks for them; your wallet signs and sends the transaction. The backend holds no key of yours.

## Setup

Requirements: Node 24, pnpm 12 (`corepack enable pnpm`), [gitleaks](https://github.com/gitleaks/gitleaks) 8.30 for the pre-commit hook, and for the app the Android SDK with an emulator or a device.

Keys: live prices need a Coingecko API key in `apps/api/.env` (a free [Demo key](https://www.coingecko.com/en/api) works). Without an Angler key the backend serves news from the recorded fixtures (demo mode).

```bash
pnpm install
cp apps/api/.env.example apps/api/.env      # add COINGECKO_API_KEY; an empty ANGLER_API_KEY means demo mode
cp apps/mobile/.env.example apps/mobile/.env
pnpm --filter @angler-pocket/api dev        # backend on http://localhost:8787
pnpm --filter @angler-pocket/mobile android # build and start the app on the emulator
```

The release APK holds the arm64-v8a build only (Seeker and current Android phones), which keeps it small. An x86_64 emulator
takes the `-x86_64` release asset when one is attached, or the debug build: `pnpm --filter @angler-pocket/mobile android` builds the ABI of the emulator that is running, and
a direct Gradle build takes `-PreactNativeArchitectures=x86_64` (see [docs/android-dev.md](docs/android-dev.md)).

Checks: `pnpm check` runs format, lint, typecheck and tests. The pre-commit hook runs gitleaks.

Architecture: [docs/architecture.md](docs/architecture.md). Android SDK, emulator and Fake Wallet: [docs/android-dev.md](docs/android-dev.md).

## Screenshots

To be added.

## License

MIT
