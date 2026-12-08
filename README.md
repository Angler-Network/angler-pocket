# Angler Pocket

When the stock market is closed, the chain is not. Angler Pocket is a native Android app for Solana Seeker.

> Built for the [Long Tail hackathon](https://superteam.fun/earn/hackathon/long-tail) (Coingecko API x Superteam), Seeker Mobile Apps track. Work in progress: this section describes the target product, and "Features" lists what works now.

**After Hours.** News about Nvidia breaks on a Saturday. Nasdaq is closed, so there is no regular-session price to react. On Solana, the tokenized Nvidia stock trades all weekend. Angler Pocket shows the news and that the market is closed. It shows what the tokenized stock did on Solana since the last close and since the article, and how deep its liquidity is. You can buy or sell it from your wallet. You get a notification for the stocks you follow or hold. A home-screen widget shows "market closed: what the chain says".

**Your wallet.** Connect your Solana wallet once. See what your tokens are worth and what moved them, and read the news about them. Get a notification when news about a token you hold breaks, with the price reaction next to it.

## Features

To be written as features land.

## How Coingecko API is used

To be written.

## How Solana Mobile is used

To be written.

## What is new in this repository

The code in this repository was written from 8 December 2026 for the hackathon, except the parts listed below.

Reused from our existing Angler apps:

- News data comes from the Angler API, our existing crypto and finance news product, used as an external data source.
- The visual design is ported from our Angler News and Angler Terminal web apps: the `--app-*` color tokens (light and dark theme), the up and down colors, the radius scale, the Sora type face and the Angler logo mark, which became the app icon and splash. The tokens live in `apps/mobile/src/global.css`. The components are rebuilt natively; no web code or view came along.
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

Checks: `pnpm check` runs format, lint, typecheck and tests. The pre-commit hook runs gitleaks.

Architecture: [docs/architecture.md](docs/architecture.md). Android SDK, emulator and Fake Wallet: [docs/android-dev.md](docs/android-dev.md).

## Screenshots

To be added.

## License

MIT
