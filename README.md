# Angler Pocket

When the stock market is closed, the chain is not. Angler Pocket is a native Android app for Solana Seeker. It shows what tokenized stocks do on Solana while their exchange is shut, and the news behind it.

> Built for the [Long Tail hackathon](https://superteam.fun/earn/hackathon/long-tail) (Coingecko API x Superteam), Seeker Mobile Apps track. Market data: [Powered by CoinGecko API](https://www.coingecko.com/en/api).

**After Hours.** News about Nvidia breaks on a Saturday. Nasdaq is closed, so there is no regular-session price. The tokenized Nvidia stock trades on Solana all weekend. The app shows the news, that the market is closed, what the token did since the last close and since the article, and how deep its liquidity is. You can buy or sell it from your wallet. You get a notification for the stocks you follow or hold, and a home-screen widget shows "market closed: what the chain says".

**Your wallet.** Connect your Solana wallet once. See what your tokens are worth and what moved them, and read the news about them. Get a notification when news about a token you hold breaks, with the price reaction next to it.

## Try it

1. Install the APK from the [latest release](https://github.com/Angler-Network/angler-pocket/releases/latest): the `arm64-v8a` file on a Seeker or an Android phone, the `x86_64` file on an emulator. It needs no key and talks to our hosted backend.
2. To connect a wallet and sign on an emulator, install the Fake Wallet (see Setup).
3. To run the backend yourself on recorded data, with no key, see Setup. Every screen works in demo mode.

## Screenshots

Taken on an Android emulator (Pixel 8) in demo mode, on the recording of 9 December 2026, by the `readme-screenshots` step of the E2E run (see [docs/e2e.md](docs/e2e.md)).

| After Hours                                                                                                                                                                                | A story                                                                                                                                                     | Buy quote                                                                                                                         | Portfolio                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| <img src="docs/screenshots/01-after-hours.png" alt="After Hours: stocks whose exchange is closed, with the move of the token on Solana since the close and since the article" width="200"> | <img src="docs/screenshots/02-story.png" alt="A story: the price chart of the NVIDIA token, its move since the close, the story, Buy and Sell" width="200"> | <img src="docs/screenshots/03-buy-quote.png" alt="The quote of a buy at the recorded price; demo mode sends no swap" width="200"> | <img src="docs/screenshots/04-portfolio.png" alt="The portfolio of a wallet: value, 24h change and holdings" width="200"> |

1. **After Hours**: news about a listed stock that came out while its exchange was closed, the market state, and what the tokenized stock did on Solana since the last close and since the article.
2. **A story**: the chart of the token (Coingecko data), the multiplier that the price was divided by, and Follow, Buy and Sell.
3. **Buy quote**: the amount, the quote and the route. In demo mode the quote is at the recorded price and no swap is sent.
4. **Portfolio**: the holdings of the wallet with their value and 24h change.

## Features

What the code on `main` does. Each screen works in demo mode (recorded data, no keys) and in live mode.

**Markets** (first tab)

- The home is a market board with a clock. The header says whether Wall Street is open or closed, when it opens next, with a countdown, and how many stocks trade on Solana. Movers lists each tokenized stock with its price and its move since the last close, the biggest move first. News lists the stories since the close, each with the price and the moves of its stock. Following lists the stocks you follow or hold, and offers the most liquid ones while it is empty.
- The board behind Movers is `GET /after-hours/board`: every tokenized stock of the ticker map that has a reliable price (the pool is over the liquidity floor and near the all-venue price), the largest move since the last close first. Each row has the price now, the price at the close, the move, about 30 prices from the close to now for a sparkline, the liquidity and the count of stories since the close. It reads the same hourly candles as the feed, so the two share them, and it is built once for `AFTER_HOURS_CACHE_TTL_SECONDS` however many clients ask. `GET /stocks/search?q=` finds any stock of the map by ticker or company name, `onBoard` says whether it has a row. In demo mode both list the stocks of the recording.
- News about US listed companies that have a tokenized stock on Solana, with the state of the exchange (open or closed, and the next open in your time zone). A story that came out while the exchange was closed says "After hours" with the weekday.
- For each story: what the tokenized stock did on Solana since the last exchange close and since the article, and the liquidity of its top pool. You can follow a stock.
- The price is the price of one share-equivalent, taken from the top pool of the token on Solana (the info sheet of the stock screen says so). The tokenized stocks are Token-2022 mints with a multiplier (splits, dividends), and the pool prices a raw unit, so the backend divides by the multiplier at the time of each price. When the multiplier is not 1, the info sheet of the stock screen shows the onchain price, the multiplier and the division. See [docs/scaled-ui-amount.md](docs/scaled-ui-amount.md).
- The stock screen has the company and its price with one move, the chart from the last close, the story, related stories, Follow in the app bar, and Buy and Sell.
- There is no exchange close price. No source with terms that allow showing it was found, so the moves start from the price of the token on Solana at the close.

**Buy and sell.** Buy or sell a tokenized stock from your wallet. The backend asks Jupiter for the quote and the transaction; the app shows the amount, the quote and the price impact (a warning when it is high); you tap "Confirm in wallet" and Mobile Wallet Adapter signs and sends. The app checks that the fee payer is your wallet first. Only tokenized stocks, paid for or sold into USDC. In demo mode the backend gives a quote at the recorded price and no transaction.

**Notifications.** Local notifications from a background task that Android runs about every 15 minutes. You turn them on in Settings.

- After Hours: a followed or held stock has news while its exchange is closed. The notification has the move on Solana and the headline, and Buy and Sell buttons (Sell only when you hold the token). A button opens the swap screen with the amount and the quote ready; it never opens the wallet by itself.
- Held tokens: news about a token you hold, with the price move since the article.
- Earnings night: a followed or held company reports after the close. One ongoing notification with the price of its tokenized stock and the move since the release, updated in place, until the exchange opens.

**Widgets.** Two home-screen widgets: Portfolio (value, 24h change, the biggest mover) and After Hours ("market closed: what the chain says" for up to three followed or held stocks). Android refreshes them at most every 30 minutes.

**Portfolio.** Connect a wallet (Mobile Wallet Adapter) or load a sample wallet without one. In demo mode every address gets the recorded sample wallet, so a connected wallet shows the sample holdings; to see a wallet as it is (an empty one too), use live mode. SPL and Token-2022 tokens with value and 24h change; dust and illiquid tokens are hidden. On a Seeker: the primary `.skr` name and the Seeker Genesis Token badge, and SKR is never hidden as dust when you hold it. Connect signs you in with Sign-In With Solana in the same wallet sheet. The home screen has a wallet chip: Connect, or the address (or `.skr` name) with a check once you are signed in. On the first run a welcome screen offers Connect wallet or Look around first.

**Token screen.** Price chart (1 hour to 90 days), liquidity, and the news about the token with the price reaction after each article.

**News about your tokens.** A section under the holdings on the Portfolio tab: news about the tokens you hold, each with the price at the article and now. A wallet with no holdings reads the news about the stocks it follows there, and offers "See a sample wallet" and "Browse stocks".

**Demo mode.** Without an Angler key the backend serves the recording of 9 December 2026 (news, prices, charts, a sample wallet, an earnings release), so trying it needs no key. Prices do not move, every article and candle keeps the time it was recorded at (the same on every screen), and each market state is marked "Recorded data, as of ...". Because nothing is newer than the recording, the background alerts of demo mode find nothing new; "Send test alert" in Settings shows one. Every wallet address gets the recorded sample wallet, so the portfolio of a connected wallet (the empty Fake Wallet too) shows the sample holdings; the empty-wallet state needs live mode. The swap is recorded too: a quote at the recorded price and no transaction, so nothing can be signed. The price impact is "Not measured in demo mode" (there is no pool to measure it against), so the high-impact warning and the refusal need live mode.

**What an emulator cannot show**

The steps to check these on a real phone are in [docs/device-checklist.md](docs/device-checklist.md).

- The `.skr` name and the Seeker badge: they need a Seeker wallet. The Fake Wallet has neither.
- A swap prompt of the wallet: the backend simulates the transaction and refuses one that would fail on chain, so a swap needs a funded wallet (USDC for a buy, the stock for a sell). The Fake Wallet holds no funds: on an emulator Buy and Sell stop at the quote, with the neutral line "Balance 0 USDC. Add USDC to buy." and a grey button that reads "Needs 10 USDC". A swap that is signed and confirmed needs a real wallet on mainnet with USDC or the stock.
- Alerts on time: Android decides when the background task runs, and an emulator delays it more. "Send test alert" in Settings shows one at once.
- Widget refresh timing: both widgets draw on an emulator (checked on the release APK, acceptance passes 2 and 3), but Android decides when they refresh in the background (every 30 minutes at best); check it on a phone.
- The default release APK holds the arm64-v8a build only; an x86_64 emulator takes the `-x86_64` release asset or the debug build (see Setup).

## How Coingecko API is used

Coingecko data is the core of the app. The backend (`apps/api`) calls it with our key; the app never does. Every
screen that shows Coingecko data says "Powered by CoinGecko API" and links to coingecko.com.

| What the user sees                                                                                      | Coingecko endpoint                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Which tokens on Solana are tokenized stocks, and for which ticker                                       | `/coins/markets?category=…` for the tokenized-stock categories (`tokenized-stock`, `xstocks-ecosystem` and the other issuer categories), `/coins/list?include_platform=true` for the Solana mint of each coin |
| The price, 24h change and liquidity of a token, and of each wallet holding                              | `/onchain/networks/solana/tokens/multi/{mints}` and `/onchain/simple/networks/solana/token_price/{mints}`                                                                                                     |
| The move on Solana since the exchange closed, since an article and since an earnings release; the chart | `/onchain/networks/solana/pools/{top pool}/ohlcv/{minute,hour,day}`                                                                                                                                           |
| The sample wallet of demo mode, picked from data                                                        | `/onchain/networks/solana/tokens/{mint}/top_holders`                                                                                                                                                          |
| Which RWA is the stock behind a ticker (read at run time, never a list of ours)                         | `/rwas/list`                                                                                                                                                                                                  |
| The price of a stock over all tokenized venues, next to the pool price, and the price check behind it   | `/rwas/markets?ids=…` (the aggregated tokenized price, 250 stocks in one request)                                                                                                                             |
| Where a stock trades now: the top three venues with their 24h volume, the venue count and the total     | `/rwas/{id}/tickers`, all pages (Basic plan or above; with a Demo key the screen shows no venues)                                                                                                             |

The price of a tokenized stock in the app is the price of its **top pool** on Solana (the pool with the deepest reserve),
divided by the Token-2022 multiplier of that moment (see [docs/scaled-ui-amount.md](docs/scaled-ui-amount.md)). It is not the
token price that Coingecko publishes for the mint, which blends all pools and can differ for a thin token with a small second
pool. The price, the chart and every move come from the same pool, so they agree with each other. The info sheet of the stock screen says "Largest
pool on Solana", with the reserve of that pool.

The pool price is checked against the **all-venue price** of the same stock: the Coingecko RWA price over all tokenized
venues (`/rwas/markets`), found by ticker. It is the reference of the stock guard and it is not the share price, so the app
says "all tokenized venues". Two levels apply, each with a percent limit from the environment. A pool under the liquidity
floor, or a pool price more than `AFTER_HOURS_MAX_REFERENCE_GAP_PCT` (5 by default) from the all-venue price, takes the
stock out of the feed, the board, the alerts, the widget and the swap. A gap above `AFTER_HOURS_NOTE_REFERENCE_GAP_PCT`
(1 by default) keeps the stock and carries the all-venue price and a flag in the feed (`allVenues`), so the app shows both
prices and does not headline the move without them. The gap is our calculation, not a Coingecko field. A stock that
Coingecko has no tokenized price for is judged by the depth of its pool alone, and a failed read is not a verdict. The venues
come from `GET /stocks/{ticker}/venues`. Demo mode has neither the all-venue price nor the venues.

The ticker map is built from these categories at run time and kept in memory for minutes, never written down: on
8 December 2026 the four tokenized-stock categories had 2,042 coins, of which 614 have a Solana mint and map to 490
US tickers. The prices of the After Hours feed are cached for one to five minutes (`AFTER_HOURS_CACHE_TTL_SECONDS`, 300 by default; a feed built with failed candles is kept shorter) and all other prices for one minute (`CACHE_TTL_SECONDS`). The recorded fixtures of demo mode come from one committed script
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
- **Seeker**: the wallet's primary `.skr` name and the Seeker Genesis Token badge on the portfolio, and SKR never hidden as dust
  in the portfolio when the wallet holds it.
  A "Seeker" card in Settings and at the top of the portfolio shows the `.skr` name, the Genesis Token and the SKR balance
  on every device and wallet (the Fake Wallet and the sample wallet too), and says "none" when the wallet has none of them.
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

Everything else is new: the ticker map, the market state, the After Hours feed, the Token-2022 price correction, earnings from SEC EDGAR, the swap route, the alerts, the widgets and the app screens.

## Third-party services

- **Coingecko API**: prices, onchain data and charts. See "How Coingecko API is used".
- **Jupiter** (Powered by Jupiter · Swap API v2): the quote and the transaction of a buy or a sell of a tokenized stock. Our backend asks for them; your wallet signs and sends the transaction. The backend holds no key of yours.

## Setup

Requirements: Node 24, pnpm 12 (`corepack enable pnpm`), [gitleaks](https://github.com/gitleaks/gitleaks) 8.30 for the pre-commit hook, and for the app the Android SDK with an emulator or a device.

Which path to take (the README matches release v0.1.0 or later):

| You have                                                                                                           | Take                                                                                                                                                    | Data                          | Keys |
| ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ---- |
| A Seeker or an arm64 Android phone                                                                                 | The release APK (`angler-pocket-<tag>-arm64-v8a.apk`) from the [latest GitHub release](https://github.com/Angler-Network/angler-pocket/releases/latest) | Live, from our hosted backend | None |
| An x86_64 Android emulator                                                                                         | The release APK `angler-pocket-<tag>-x86_64.apk` from the same release, plus the Fake Wallet (below)                                                    | Live, from our hosted backend | None |
| No phone, or you want the recorded data (needs an emulator, the Android SDK and a Gradle build of several minutes) | The backend in demo mode (below), then the debug build on an emulator                                                                                   | Recorded fixtures             | None |

The release APK always talks to the hosted backend; it cannot be pointed at a local one. Demo mode with the app needs the debug build.

**Fake Wallet** (to connect and sign on an emulator): install `fakewallet-v1-debug.apk` from the [Mobile Wallet Adapter release v2.2.1](https://github.com/solana-mobile/mobile-wallet-adapter/releases/tag/v2.2.1) with `adb install fakewallet-v1-debug.apk`.

**Backend in demo mode.** No key is needed: with an empty `ANGLER_API_KEY` the backend serves the recorded fixtures.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/mobile/.env.example apps/mobile/.env
pnpm --filter @angler-pocket/api dev        # backend on http://localhost:8787
curl localhost:8787/health                  # {"status":"ok","demo":true,"commit":null}  (commit is set in the hosted image)
curl localhost:8787/after-hours             # the recorded After Hours feed
curl "localhost:8787/alerts?wallet=$(jq -r .wallet apps/api/fixtures/portfolio/wallet.json)&since=2026-12-01T00:00:00Z"  # alerts: `wallet` (a Solana address) and `since` (an ISO time) are both required, else 400 invalid_wallet (no or a bad wallet) or 400 invalid_query (no or a bad since)
```

**Backend in live mode.** Set these in `apps/api/.env`: `ANGLER_API_KEY` (live mode starts when it is set; `DEMO_MODE=true` forces demo mode), `COINGECKO_API_KEY` (a free [Demo key](https://www.coingecko.com/en/api) works), and `SEC_USER_AGENT` (the SEC asks for a contact in the User-Agent). The keys stay on the backend; the app holds none. `SOLANA_RPC_URL` is the public endpoint by default and is rate limited, so use your own RPC URL for more than a try.

**App.** With the backend running and an emulator or a device connected:

```bash
pnpm --filter @angler-pocket/mobile android # build, install and start the app; it reaches the backend at 10.0.2.2:8787
```

The first build downloads the Android toolchain and takes several minutes. To connect a wallet on an emulator, install the Fake Wallet: [docs/android-dev.md](docs/android-dev.md). The release APK holds the arm64-v8a build only (Seeker and current Android phones), which keeps it small. An x86_64 emulator takes the `-x86_64` release asset when one is attached (the `release-apk` workflow builds it with `abi: x86_64`), or the debug build: `pnpm --filter @angler-pocket/mobile android` builds the ABI of the emulator that is running, and a direct Gradle build takes `-PreactNativeArchitectures=x86_64` (see the same page).

Checks: `pnpm check` runs format, lint, typecheck and tests (under a minute with warm caches). The pre-commit hook runs gitleaks.

Architecture: [docs/architecture.md](docs/architecture.md). Android SDK, emulator and Fake Wallet: [docs/android-dev.md](docs/android-dev.md). Deploy: [docs/deploy.md](docs/deploy.md).

## License

MIT
