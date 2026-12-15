# Angler Pocket: After Hours for tokenized stocks

The regular US session ends at 4 PM ET. Solana does not close. News breaks on a Saturday, your broker shows Friday's close, and the tokenized Nvidia on Solana still trades. Angler Pocket puts its price, the move since the close and the news behind it on your Seeker: in the app, on the lock screen and on the home screen. You trade from the notification, signed in your wallet.

**Live:** [pocket.angler.network](https://pocket.angler.network) · **Video:** the 8-second demo loop is on the website; the link to the full video goes here when it is published · **Quickstart:** [2 minutes](#quickstart-2-minutes) · **Release:** [v0.3.1](https://github.com/Angler-Network/angler-pocket/releases/tag/v0.3.1), built from commit [`a0b3670`](https://github.com/Angler-Network/angler-pocket/commit/a0b3670); this README describes it.

[Download the APK](https://github.com/Angler-Network/angler-pocket/releases/latest) · [Honest limits](docs/submission/limits.md) · [Project description](docs/submission/project-description.md) · [dApp Store readiness](docs/operate/dapp-store.md) · [More screenshots](docs/operate/screenshots.md)

Powered by [CoinGecko API](https://www.coingecko.com/en/api) · Built for Solana Seeker, for the [Long Tail hackathon](https://superteam.fun/earn/hackathon/long-tail) (CoinGecko API x Superteam, Seeker Mobile Apps track).

<p align="center"><img src="docs/screenshots/05-earliest-we-found.png" alt="Shared link: a CNBC story shared to Angler Pocket matches an earlier Bloomberg story 2 h 33 min before it, with the move of the MSFT token on Solana from 00:43 to 12:09 UTC (-0.52%)" width="270"></p>

<p align="center">Share a news link to Angler Pocket: it finds the earliest publication of the story and the move of the stock token on Solana since then.</p>

<p align="center"><img src="docs/screenshots/alert-quote-after-hours.webp" alt="An alert for NVDA arrives while Wall Street is closed; a tap on Buy in the notification opens the trade with 10 USDC set and the quote loaded, one tap before the wallet; then the Markets board shows the movers since the Friday close" width="270"></p>

<p align="center">An alert arrives while Wall Street is closed. Buy in the notification opens the quote, one tap before the wallet.</p>

| Markets, closed                                                                                                                                                                                                    | Buy quote                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <img src="docs/screenshots/01-after-hours.png" alt="Markets: Wall Street is closed, the Closed pill with the time to the open, the Movers card with price, sparkline and move since the Friday close" width="220"> | <img src="docs/screenshots/03-buy-quote.png" alt="Buy NVIDIA: 10 USDC, the quote for 0.0781 NVDAx and the price per share against the pool price" width="220"> |

Stills at full resolution (1080 x 2400) from the release APKs v0.2.6 and v0.2.8 on an Android emulator against the live backend. The other screens are in [docs/operate/screenshots.md](docs/operate/screenshots.md). Prices and moves are data by [CoinGecko](https://www.coingecko.com/en/api).

## Quickstart (2 minutes)

Install the APK, connect a wallet, sign in, and read a quote. Nothing in it spends money.

| File                                                                                                                                                                         | SHA-256                                                            |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| [`angler-pocket-v0.3.1-arm64-v8a.apk`](https://github.com/Angler-Network/angler-pocket/releases/download/v0.3.1/angler-pocket-v0.3.1-arm64-v8a.apk) (Seeker, Android phones) | `46835ef81881c5d99c9917d27aaa96acf85f14cf8c09adc26a595fce389b71a2` |
| [`angler-pocket-v0.3.1-x86_64.apk`](https://github.com/Angler-Network/angler-pocket/releases/download/v0.3.1/angler-pocket-v0.3.1-x86_64.apk) (emulator)                     | `6e7162f556ee870197b63ec0c98e0d46f3cc56829cdd1bc66f8d53559684ef07` |

Check the file with `sha256sum angler-pocket-v0.3.1-x86_64.apk`.

1. Emulator: a fresh x86_64 image, then `adb install angler-pocket-v0.3.1-x86_64.apk` and `adb install fakewallet-v1-debug.apk` (the Solana Mobile Fake Wallet, from the [Mobile Wallet Adapter release v2.2.1](https://github.com/solana-mobile/mobile-wallet-adapter/releases/tag/v2.2.1), SHA-256 `d9f8a93536cf5828374807a87aedb4d70b982d6cf1083f1acba889c9bda00bf8`). On a Seeker or a phone, install the `arm64-v8a` file and use your wallet.
2. Open Angler Pocket and tap **Connect wallet**. One wallet sheet connects and signs you in: it shows "Sign in with Solana", the name "Angler Pocket", the host `pocket-api.angler.network` and the status **Verification successful**. Tap **Sign in**.
3. The Markets screen opens with a chip that shows your short address and a check. **Settings** says "Signed in".
4. Open a stock, tap **Buy**, tap a chip, and read the quote: the amount you get, the least you receive, the slippage, when it was quoted, and the price per share against the pool price.

What we saw, on 14 December 2026, with release v0.2.8 (on v0.2.9 the connect and sign-in steps were repeated the same day and gave the same result): an Android 16 (API 36) x86_64 emulator image with Google APIs (Pixel 6 profile, 1080 x 2400), wiped before the run, and the Fake Wallet 1.0. On 15 December 2026 the same steps on v0.3.0 and on v0.3.1 (a Pixel 8 emulator profile, 1080 x 2400, app data cleared before each run) gave the same wallet sheet with **Verification successful** and the same quote screen.

| Step                                   | Result                                                                                                                                                                                                              |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Connect wallet and Sign-In With Solana | Works. The wallet sheet says "Verification successful"; the app shows the signed-in chip and "Signed in" in Settings.                                                                                               |
| Buy: amount and quote                  | Works. On a wallet with no funds the quote shows, with its time ("Quoted 06:52 UTC. It has no transaction to sign until the wallet holds enough."), and the button reads "Needs 10.00 USDC": it stops at the quote. |
| Swap signed and confirmed on chain     | Not done on the emulator: the Fake Wallet holds no funds. It needs a funded wallet; see [docs/submission/limits.md](docs/submission/limits.md).                                                                     |

More to try: tap **Follow** on a stock and allow alerts; in **Settings** tap **Send test alert** and tap **Buy** on the notification (it opens the quote, one tap before the wallet); share a line such as "NVDA beats estimates" from any app to Angler Pocket.

The stills and the checks of this run are in [docs/operate/device-checklist.md](docs/operate/device-checklist.md). To run the backend on recorded data with no key, see [Setup](#setup).

## Features

What the code on `main` does. Each screen works in demo mode (recorded data, no keys) and in live mode.

**Markets** (first tab)

- The home is a market board with a clock. The header says whether Wall Street is open or closed, when it opens next, with a countdown, and how many stocks trade on Solana. Movers lists each tokenized stock with its price and its move since the last close, the biggest move first. News lists the stories since the close, each with the price and the moves of its stock. Following lists the stocks you follow or hold, and offers the most liquid ones while it is empty.
- Wallets lists wallets that bought a token before news about it came out: how often, how often the price followed in the next hour, and the notes behind it. You can follow a wallet (after a sign-in) and get an alert when it buys, and when news about that token comes out after. A correlation, not knowledge of anything; see [docs/features/smart-wallets.md](docs/features/smart-wallets.md).
- The board behind Movers is `GET /after-hours/board`: every tokenized stock of the ticker map that has a reliable price (the pool is over the liquidity floor and near the all-venue price). The deep pools come first: a top pool of at least `BOARD_DEEP_POOL_USD` and a pool price next to the all-venue price. The others follow under "Smaller pools and price gaps"; a row names its pool size when the pool is under that level. The board sends the level as `deepPoolUsd`. Each group lists the largest move since the last close first, and an amber dot marks a pool price that is away from the other venues. Each row has the price now, the price at the close, the move, about 30 prices from the close to now for a sparkline, the liquidity and the count of stories since the close. It reads the same hourly candles as the feed, so the two share them, and it is built once for `AFTER_HOURS_CACHE_TTL_SECONDS` however many clients ask. `GET /stocks/search?q=` finds any stock of the map by ticker or company name, `onBoard` says whether it has a row. In demo mode both list the stocks of the recording.
- News about US listed companies that have a tokenized stock on Solana, with the state of the exchange (open or closed, and the next open in your time zone). A story that came out while the exchange was closed says "After hours" with the weekday.
- For each story: what the tokenized stock did on Solana since the last exchange close and since the article, and the liquidity of its top pool. You can follow a stock.
- The price is the price of one share-equivalent, taken from the top pool of the token on Solana (the info sheet of the stock screen says so). The tokenized stocks are Token-2022 mints with a multiplier (splits, dividends), and the pool prices a raw unit, so the backend divides by the multiplier at the time of each price. When the multiplier is not 1, the info sheet of the stock screen shows the onchain price, the multiplier and the division. See [docs/features/scaled-ui-amount.md](docs/features/scaled-ui-amount.md).
- The stock screen has the company and its price with one move, the chart from the last close, the story, related stories, Follow in the app bar, and Buy and Sell. Under the story it shows where the stock trades (the top venues, `GET /stocks/{ticker}/venues`), every tokenized version of it on Solana (`GET /stocks/{ticker}/versions`), and, while the exchange is closed, the next open estimate. When two reliable versions exist, "Same news, two markets" shows how the two deepest pools moved over the same window since the headline ([docs/features/headline-comparison.md](docs/features/headline-comparison.md)); it shows nothing when it cannot compute it, never a guess.
- After an alert, the story and the quote screen show "Since your alert": the price then and now, and the newer stories ([docs/features/alert-since.md](docs/features/alert-since.md)).

**Share to Pocket.** Share text from any app into Angler Pocket. A `$TICKER`, a ticker, a company name or a Solana address in it opens the stock or the token; two stocks open a short list; no match opens the search with the text. Share a news link and the app shows "Earliest we found": the oldest publication that Angler holds for the story of the link, the link you shared, and the move of the stock token on Solana since that first publication (`GET /news/first-publication?url=`). It searches the English news of the last 48 hours, never opens the link, and says "No matching story" when it finds none; demo mode has no news archive, so it shows no card there. See [docs/features/share-target.md](docs/features/share-target.md).

**Deep links.** The app answers `anglerpocket://stock/{ticker}` and `anglerpocket://token/{mint}`, for example `adb shell am start -a android.intent.action.VIEW -d anglerpocket://stock/NVDA`.

**Buy and sell.** Buy or sell a tokenized stock from your wallet. The backend asks Jupiter for the quote and the transaction; the app shows the amount, the price per share against the price on the stock screen (a warning when you pay more than the screen price) and, under Details, the route price impact; you tap "Confirm in wallet" and Mobile Wallet Adapter signs and sends. The app checks that the fee payer is your wallet first. Only tokenized stocks, paid for or sold into USDC. In demo mode the backend gives a quote at the recorded price and no transaction.

**Notifications.** Local notifications from a background task that Android runs about every 15 minutes, so an alert follows the news by minutes, not seconds; there is no push server. Settings shows the time of the last check. On a stock screen you can set a threshold for the move since the close and a floor for the pool; an alert then waits for it and says why it came. You turn them on in Settings.

- After Hours: a followed or held stock has news while its exchange is closed. The notification has the move on Solana and the headline, and Buy and Sell buttons (Sell only when you hold the token). A button opens the swap screen with the amount and the quote ready; it never opens the wallet by itself.
- Held tokens: news about a token you hold, with the price move since the article.
- Earnings night: a followed or held company reports after the close. One ongoing notification with the price of its tokenized stock and the move since the release, updated in place, until the exchange opens.

**Widgets.** Two home-screen widgets: Portfolio (value, 24h change, the biggest mover) and After Hours ("market closed: what the chain says" for up to three followed or held stocks). Android refreshes them at most every 30 minutes.

**Portfolio.** Connect a wallet (Mobile Wallet Adapter) or load a sample wallet without one. In demo mode every address gets the recorded sample wallet, so a connected wallet shows the sample holdings; to see a wallet as it is (an empty one too), use live mode. SPL and Token-2022 tokens with value and 24h change; dust and illiquid tokens are hidden. On a Seeker: the primary `.skr` name and the Seeker Genesis Token badge, and SKR is never hidden as dust when you hold it. Connect signs you in with Sign-In With Solana in the same wallet sheet. The home screen has a wallet chip: Connect, or the address (or `.skr` name) with a check once you are signed in. On the first run a welcome screen offers Connect wallet or Look around first.

**Token screen.** Price chart (1 hour to 90 days), liquidity, and the news about the token with the price reaction after each article.

**News about your tokens.** A section under the holdings on the Portfolio tab: news about the tokens you hold, each with the price at the article and now. A wallet with no holdings reads the news about the stocks it follows there, and offers "See a sample wallet" and "Browse stocks".

**Demo mode.** Without an Angler key the backend serves a recording (news, prices, charts, a sample wallet, an earnings release), so trying it needs no key. The details are in [docs/submission/limits.md](docs/submission/limits.md).

**Limits.** What an emulator cannot show, what demo mode does not do and why there is no exchange close price: [docs/submission/limits.md](docs/submission/limits.md).

## Next open estimate (experimental)

This is an experiment, kept out of the first steps. While Wall Street is closed, the stock screen shows, below the story, where a stock is likely to open and how the earlier estimates did. "The
open" is measured on chain: the price of the tokenized stock on Solana in the first minutes after the bell (the open of the
15 minute candle that starts at the bell), because no free source of equity prices allows us to show the official open. The
estimate is a line fitted on past closes for each number of hours before the open, with a range from the errors on sessions that
the line was not fitted on, scaled to how much the line misses on that stock. The model, the fit and its settings are in [docs/features/gap-model.md](docs/features/gap-model.md). Each estimate is
appended to a log before the open and graded after it: [docs/features/gap-log.md](docs/features/gap-log.md).

| Hours to the open | Test samples     | Model error | No-gap error | Move-so-far error | Model direction | Move-so-far direction |
| ----------------- | ---------------- | ----------- | ------------ | ----------------- | --------------- | --------------------- |
| up to 2 h         | 2136 (63 opens)  | 0.79%       | 1.86%        | 0.78%             | 85%             | 85%                   |
| 2 to 8 h          | 6409 (63 opens)  | 1.09%       | 1.86%        | 1.08%             | 77%             | 78%                   |
| 8 to 24 h         | 11168 (63 opens) | 1.57%       | 1.95%        | 1.55%             | 67%             | 66%                   |
| 24 to 48 h        | 5157 (13 opens)  | 2.18%       | 2.44%        | 2.11%             | 68%             | 62%                   |
| 48 h and more     | 3522 (12 opens)  | 2.26%       | 2.38%        | 2.25%             | 66%             | 62%                   |

Error is the mean absolute error of the gap in percentage points. Direction is how often the sign of the gap was right. The
data is 18 tokenized stocks with a deep pool and 250 opens from 15 December 2025 to 11 December 2026: the model was fitted on
the older 187 and tested on the newest 63. The table is printed by the fit script (`pnpm --filter @angler-pocket/api
fit-gap-model`).

How to read it. The model beats "no gap" clearly: its error is 5% to 57% lower, and the closer the open, the larger the
difference. It does not beat "the gap is the move so far": the two errors are within 0.1 points of each other, so most of what
the model knows is the move since the close. What it adds is a range from the measured errors, and a better call on the
direction over a weekend (68% against 62% at 24 to 48 hours, 66% against 62% from 48 hours). The estimate is a guide with a
range, not advice. Samples of one open share one gap, so the number of opens is the honest measure of how much data there is.

## Smart wallets

Some wallets bought a token before news about it came out. The app lists them with a track record and, for the ones you follow, shows the buys they make now.

- **Track record.** It comes from the Movers API (`MOVERS_BASE_URL`), through `GET /smart-wallets`. For each wallet it counts N notes where the wallet bought before the news, and K of them where the price followed in the hour after. Samples are small, the window is one hour, and it shows a correlation, not knowledge: a wallet that bought before the news is not known to have known anything. The app shows the rate K/N only from a few notes.
- **Activity.** `GET /smart-wallets/activity` reads the buys of the wallets you follow from the chain, through our RPC, so it may lag. A buy is a token that the wallet got while it gave a stablecoin or SOL; sells and plain transfers are not buys. Each buy carries the first Angler news about the token after it. The backend reads at most `WALLET_ACTIVITY_MAX_SIGNATURES` recent transactions of a wallet; a wallet with more in the window, or one that could not be read, is listed in `unavailable`, so a missing buy is not read as no trade.
- **Demo mode.** The track records are the recorded ones in `apps/api/fixtures/smart-wallets.json` (`pnpm --filter @angler-pocket/api record-smart-wallets`), and the activity feed makes no chain read.

## How CoinGecko API is used

CoinGecko data is the core of the app. The backend (`apps/api`) calls it with our key; the app never does. Every
screen that shows CoinGecko data says "Powered by CoinGecko API" and links to coingecko.com; the home-screen widgets,
where the line is short, say "Data by CoinGecko".

The backend is open to read: [`/llms.txt`](https://pocket-api.angler.network/llms.txt) is a short guide to every route with a curl for each, [`/openapi.json`](https://pocket-api.angler.network/openapi.json) is the OpenAPI 3.1 document, and `GET /` lists the routes as JSON. Every answer that holds CoinGecko data is to be shown with "Data by CoinGecko API".

| What the user sees                                                                                                                             | CoinGecko endpoint                                                                                                                                                                                            |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Which tokens on Solana are tokenized stocks, and for which ticker                                                                              | `/coins/markets?category=…` for the tokenized-stock categories (`tokenized-stock`, `xstocks-ecosystem` and the other issuer categories), `/coins/list?include_platform=true` for the Solana mint of each coin |
| The price, 24h change and liquidity of a token, and of each wallet holding                                                                     | `/onchain/networks/solana/tokens/multi/{mints}` and `/onchain/simple/networks/solana/token_price/{mints}`                                                                                                     |
| The price and 24h change of SOL over all its markets, and the pools of wrapped SOL (SOL candles come from the deepest pool whose price agrees) | `/asset_platforms`, `/simple/price?ids=solana` and `/onchain/networks/solana/tokens/{mint}/pools`                                                                                                             |
| The move on Solana since the exchange closed, since an article and since an earnings release; the chart                                        | `/onchain/networks/solana/pools/{top pool}/ohlcv/{minute,hour,day}`                                                                                                                                           |
| The sample wallet of demo mode, picked from data                                                                                               | `/onchain/networks/solana/tokens/{mint}/top_holders`                                                                                                                                                          |
| Which RWA is the stock behind a ticker (read at run time, never a list of ours)                                                                | `/rwas/list`                                                                                                                                                                                                  |
| The price of a stock over all tokenized venues, next to the pool price, and the price check behind it                                          | `/rwas/markets?ids=…` (the aggregated tokenized price, 250 stocks in one request)                                                                                                                             |
| Where a stock trades now: the top three venues with their 24h volume, the venue count and the total                                            | `/rwas/{id}/tickers`, all pages (Basic plan or above; with a Demo key the screen shows no venues)                                                                                                             |
| Every tokenized version of a stock on Solana: issuer, price, gap to the all-venue price, 24h volume, liquidity                                 | The ticker map (categories above), the pool data of `/onchain/networks/solana/tokens/multi/{mints}` (`volume_usd.h24`, the top pool reserve), and the all-venue price of `/rwas/markets`                      |

The price of a tokenized stock in the app is the price of its **top pool** on Solana (the pool with the deepest reserve),
divided by the Token-2022 multiplier of that moment (see [docs/features/scaled-ui-amount.md](docs/features/scaled-ui-amount.md)). It is not the
token price that CoinGecko publishes for the mint, which blends all pools and can differ for a thin token with a small second
pool. The price, the chart and every move come from the same pool, so they agree with each other. The info sheet of the stock screen says "Largest
pool on Solana", with the reserve of that pool.

The pool price is checked against the **all-venue price** of the same stock: the CoinGecko RWA price over all tokenized
venues (`/rwas/markets`), found by ticker. It is the reference of the stock guard and it is not the share price, so the app
says "all tokenized venues". Two levels apply, each with a percent limit from the environment. A pool under the liquidity
floor, or a pool price more than `AFTER_HOURS_MAX_REFERENCE_GAP_PCT` (5 by default) from the all-venue price, takes the
stock out of the feed, the board, the alerts, the widget and the swap. A gap above `AFTER_HOURS_NOTE_REFERENCE_GAP_PCT`
(1 by default) keeps the stock and carries the all-venue price and a flag in the feed (`allVenues`), so the app shows both
prices and does not headline the move without them. The gap is our calculation, not a CoinGecko field. A stock that
CoinGecko has no tokenized price for is judged by the depth of its pool alone, and a failed read is not a verdict. The venues
come from `GET /stocks/{ticker}/venues`, and the tokenized versions of a stock, each with its gap to the all-venue price, from `GET /stocks/{ticker}/versions`. Demo mode has neither the all-venue price nor the venues: its versions come from the recording, with their pool price and liquidity, and with no gap and no volume.

The ticker map is built from these categories at run time and kept in memory for minutes, never written down: on
8 December 2026 the four tokenized-stock categories had 2,042 coins, of which 614 have a Solana mint and map to 490
US tickers. The prices of the After Hours feed are cached for one to five minutes (`AFTER_HOURS_CACHE_TTL_SECONDS`, 300 by default; a feed built with failed candles is kept shorter) and all other prices for one minute (`CACHE_TTL_SECONDS`). The recorded fixtures of demo mode come from one committed script
(`pnpm --filter @angler-pocket/api record-fixtures`) that picks every token from CoinGecko data.

The tokenized stocks are Token-2022 mints with a scaled UI amount, so the onchain pool price is per raw unit. The
backend reads the multiplier of each mint from the chain and shows the price of one UI token (the onchain price divided
by the multiplier at the instant of that price, candle by candle), so a split is not a move. The app shows the
multiplier and the onchain price next to it when the multiplier is not 1; see
[docs/features/scaled-ui-amount.md](docs/features/scaled-ui-amount.md). The "since the close" move starts from the price of the token on
Solana at the close. The app shows no exchange close price: no source with terms that allow showing it was found,
and our own Angler API has none.

## How Solana Mobile is used

The app was scaffolded with `npx solana-mobile@latest create` from the official `expo-kit-wallet` template.

- **Mobile Wallet Adapter**: connect, Sign-In With Solana, and sign-and-send of a buy or a sell of a tokenized stock.
  The app checks that the fee payer of the transaction is the connected wallet before the wallet sees it. It works
  with Seeker's wallet, Phantom and the Solana Mobile Fake Wallet.
- **Seeker**: the wallet's primary `.skr` name and the Seeker Genesis Token badge on the portfolio, and SKR never hidden as dust
  in the portfolio when the wallet holds it.
  A "Seeker" card in Settings and under the portfolio total shows the `.skr` name, the Genesis Token and the SKR balance
  that the wallet has. A wallet with none of them (the Fake Wallet and the sample wallet too) gets one quiet row that says
  what shows there on a Seeker.
- **Android native**: two home-screen widgets (Portfolio, and After Hours: "market closed: what the chain says"), and
  notifications with Buy and Sell actions that open the prepared swap.
- **Solana**: wallet balances (SPL and Token-2022) through our backend's RPC proxy, so no RPC key is in the app.
- **On a real device**: what an emulator cannot show (the Seeker wallet, `.skr` and the badge, notifications in the background, the widgets, the backend of the APK) is in [docs/operate/device-checklist.md](docs/operate/device-checklist.md).

## What is new in this project

The code in this repository was written from 8 December 2026 for the hackathon, for this project alone, except the shared Angler parts listed after the table.

| Core piece         | What it does                                                                                              | Where                                                                                              |
| ------------------ | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Ticker map         | Maps an equity ticker to its tokenized tokens on Solana, generated from CoinGecko data, never a hand list | `apps/api/src/ticker-map`                                                                          |
| Market state       | Open or closed, the last close, the next open, from an exchange calendar source                           | `apps/api/src/market`                                                                              |
| After Hours feed   | News of listed companies with the move of the tokenized stock since the close and since the article       | `apps/api/src/after-hours`                                                                         |
| Stock guard        | Refuses a price from a thin pool or one far from the all-venue price, and corrects Token-2022 multipliers | `apps/api/src/stock-guard`, [docs/features/scaled-ui-amount.md](docs/features/scaled-ui-amount.md) |
| Markets board      | Every stock with a reliable price, sparkline and move since the close                                     | `apps/api/src/after-hours`, `apps/mobile/src/features/markets`                                     |
| Swap route         | Quote and unsigned transaction through Jupiter, simulated on our RPC before the wallet sees it            | `apps/api/src/swap`, `apps/mobile/src/features/swap`                                               |
| Alerts             | Background check, matching of followed and held stocks, notifications with Buy and Sell                   | `apps/mobile/src/features/alerts`, [docs/features/alerts.md](docs/features/alerts.md)              |
| Earnings night     | Earnings releases from SEC EDGAR and the ongoing notification                                             | `apps/api/src/earnings`, `apps/api/src/sec`                                                        |
| Widgets            | Portfolio and After Hours home-screen widgets                                                             | `apps/mobile/src/features/widget`, [docs/features/widget.md](docs/features/widget.md)              |
| Share to Pocket    | Opens a stock or token from shared text                                                                   | `apps/mobile/src/features/share`                                                                   |
| Next open estimate | Experimental estimate with a graded track record                                                          | `apps/api/src/gap`, [docs/features/gap-model.md](docs/features/gap-model.md)                       |
| Wallet and Seeker  | Connect, Sign-In With Solana, `.skr` name and Seeker badge                                                | `apps/mobile/src/features/wallet`, `apps/mobile/src/features/seeker`                               |
| Landing site       | The website served by the same backend                                                                    | `apps/api/src/landing`                                                                             |

Reused from our existing Angler apps:

- News data comes from the Angler API, our existing crypto and finance news product, used as an external data source.
- The visual design is ported from our Angler News and Angler Terminal web apps: the `--app-*` color tokens (light and dark theme), the up and down colors, the radius scale, the Sora type face and the Angler logo mark, which became the app icon and splash. The tokens live in `apps/mobile/src/global.css`. The components follow the anatomy of the Angler Trade terminal and Angler News (cards with a title row, tables, news feed rows, chips, state frames, the tab bar and the chart theme), rebuilt in React Native in `apps/mobile/src/components/ui`; no web code or view came along.
- The recipe that makes a swap transaction one that Phantom and Seeker sign and send (Jupiter Swap V2 without the JupiterZ market makers, simulation on our RPC, explicit compute and loaded-accounts limits sized from it, a priority fee from the recent fees) is ported from the Angler Terminal (`lib/solana/simulate-server.ts`, `lib/venues/titan/server.ts` and `docs/venues/jupiter.md`). It is rewritten here in TypeScript on `@solana/kit` for this backend: `apps/api/src/swap/wallet-transaction.ts`.

Everything else is new.

## Third-party services

- **CoinGecko API**: prices, onchain data and charts. See "How CoinGecko API is used".
- **Jupiter** (Powered by Jupiter · Swap API v2): the quote and the transaction of a buy or a sell of a tokenized stock. Our backend asks for them; your wallet signs and sends the transaction. The backend holds no key of yours.

## Project structure

```
apps/
  api/                  The backend (Hono, TypeScript). Holds the Coingecko and Angler keys.
    src/
      app.ts, main.ts   The app factory and the server entry (warm-up.ts primes the caches at start)
      core/             Plumbing every feature uses: config, upstream fetch, caches, rate limit, shared token types
      wiring/           Builds the feature services from the config and the live sources
      demo/             Demo mode: the recorded fixtures behind every feature
      routes/           HTTP routes: market/ (stocks, news, feed, first publication, earnings), wallet/ (portfolio, swap, alerts, smart wallets, rpc), site/ (landing, identity, discovery)
      after-hours/      The After Hours feed, the board, a stock with its versions and its next open
      angler/           The Angler news API client
      coingecko/        The Coingecko client and the market reads built on it
      news/, earnings/, alerts/, first-publication/, smart-wallets/, swap/, stock-guard/, ticker-map/,
      portfolio/, solana/, sec/, gap/, market/, landing/, discovery/   One feature or source each
    scripts/            record/, gap-fit/, gap-log/, live-smoke/, tools/ (not part of the server image)
    test-support/       Test helpers and sample data (not part of the server image)
    fixtures/, data/    Recorded demo data and the generated exchange sessions and gap model
    public/             Static files of the landing page and the wallet identity files
  mobile/               The Android app (Expo, React Native)
    src/
      app/              Routes of the app (Expo Router); a route file mounts a view or lays out the app
      views/            One folder per screen: the blocks that compose it (`<feature>-feature-*.tsx`) and the hooks only it uses
      features/         One folder per feature: data-access/ (hooks, stores), ui/ (components), util/ (pure code); a small feature keeps its files flat
      components/       Shared UI: ui/ (cards, chips, text), chart/, brand/, api/, shell/
      platform/         Code with no view that every feature uses: api/ (client, query hook), shell/ (theme, clocks), storage/ (JSON stores)
      providers/        The app root: providers and the app focus hook
      background/       The background task of the alerts
      lib/              Pure helpers: format/, chart/, market/
      config.ts         The one typed configuration module
packages/
  shared/               The zod schemas and types that the app and the backend share
docs/                   One topic per file: features/, operate/, submission/ (index in docs/README.md)
dapp-store/             The listing text and images for the Solana dApp Store
```

Dependencies point one way: `core` and the sources (`coingecko`, `angler`, `solana`, `sec`) are below the features, `demo` and `wiring` are above them, `routes` and `app.ts` are on top. In the app, `features` never import `views`, `views` and `app` sit on top. No import cycle exists between these folders in the code that runs (the tests next to the code import the app and the wiring, so they are left out).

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

The first build downloads the Android toolchain and takes several minutes. To connect a wallet on an emulator, install the Fake Wallet: [docs/operate/android-dev.md](docs/operate/android-dev.md). The release APK holds the arm64-v8a build only (Seeker and current Android phones), which keeps it small. An x86_64 emulator takes the `-x86_64` release asset when one is attached (the `release-apk` workflow builds it with `abi: x86_64`), or the debug build: `pnpm --filter @angler-pocket/mobile android` builds the ABI of the emulator that is running, and a direct Gradle build takes `-PreactNativeArchitectures=x86_64` (see the same page).

The app reads two build-time values from `apps/mobile/.env` (copy `apps/mobile/.env.example`): `EXPO_PUBLIC_API_URL`, the only endpoint it talks to (a release build refuses a URL that is not `https://`), and `EXPO_PUBLIC_SAMPLE_WALLET`, the public address that "Try a sample wallet" loads (empty hides the button). Neither is a secret.

Checks: `pnpm check` runs format, lint, typecheck, knip (unused code and dependencies) and tests (about six minutes from a clean clone, under a minute with warm caches). The pre-commit hook runs gitleaks.

Other commands (run from the repository root; each `pnpm --filter @angler-pocket/api <name>` reads `apps/api/.env`):

| Command                                                        | What it does                                                                                                                                                                                                               |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm --filter @angler-pocket/api test:system`                 | Asks a running backend in demo mode over HTTP, with one probe for every route (`API_URL`, default `http://127.0.0.1:8787`), and starts the Docker image `API_IMAGE` without keys to check it refuses to start in live mode |
| `pnpm --filter @angler-pocket/api live-smoke`                  | Asks the hosted backend (`LIVE_API_URL`, required) whether it is live, the feed has news, a wallet is valued and the prices of scaled stocks match CoinGecko                                                               |
| `pnpm --filter @angler-pocket/api record-fixtures`             | Records every demo fixture from live data (needs `ANGLER_API_KEY`, `COINGECKO_API_KEY` and `SEC_USER_AGENT`; refuses while the exchange is open). `record-after-hours` and `record-earnings` record one part               |
| `pnpm --filter @angler-pocket/api record-ticker-map-samples`   | Picks the sample coins of the ticker map tests from CoinGecko data. `ticker-map-report` prints what the map built and how many calls it took                                                                               |
| `pnpm --filter @angler-pocket/api simulate-swap`               | Gets a real quote and an unsigned transaction for a public wallet and simulates it on `SOLANA_RPC_URL`. Nothing is signed or sent                                                                                          |
| `pnpm --filter @angler-pocket/api fit-gap-model` and `gap-log` | Fit the next open model and append one run of its graded track record ([docs/features/gap-model.md](docs/features/gap-model.md), [docs/features/gap-log.md](docs/features/gap-log.md))                                     |
| `pnpm --filter @angler-pocket/mobile android:release`          | Builds a release APK signed with your own keystore ([docs/operate/deploy.md](docs/operate/deploy.md))                                                                                                                      |
| `pnpm --filter @angler-pocket/mobile doctor`                   | Runs `expo-doctor` on the app                                                                                                                                                                                              |

**Backend routes.** The source of truth is [`/llms.txt`](https://pocket-api.angler.network/llms.txt) and [`/openapi.json`](https://pocket-api.angler.network/openapi.json); a test fails when a route is missing from them.

| Route                                                                   | What                                                                                                     |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `GET /after-hours`, `GET /after-hours/board`                            | The After Hours feed, and the board of every stock with a reliable price                                 |
| `GET /stocks/search`, `GET /stocks/{ticker}`                            | Search the ticker map; one stock with its stories                                                        |
| `GET /stocks/{ticker}/venues`, `/versions`, `/comparison`, `/next-open` | Where it trades, its tokenized versions, two versions over one window, the next open estimate            |
| `GET /earnings-events`                                                  | Earnings releases (SEC EDGAR) for the tickers you ask about                                              |
| `GET /smart-wallets`, `GET /smart-wallets/activity`                     | Wallets that bought before news, with their track record, and the buys of the wallets you follow         |
| `GET /alerts`                                                           | The alerts that the app's background check turns into notifications                                      |
| `GET /news`, `GET /tokens/{mint}/news`, `GET /news/first-publication`   | News about tokens, news of one token, and the earliest publication of a shared link                      |
| `GET /portfolio/{wallet}`, `GET /tokens/{mint}/ohlcv`                   | The priced holdings of a wallet, and the candles of a token                                              |
| `POST /swap`, `POST /rpc`                                               | The quote and unsigned transaction of a buy or sell, and the Solana RPC proxy (the app holds no RPC key) |
| `GET /health`, `GET /`, `GET /llms.txt`, `GET /openapi.json`            | Status (demo or live, and the commit), the route index, the guide and the OpenAPI document               |
| `GET /.well-known/assetlinks.json`, `GET /app-icon.png`                 | The app identity that a wallet verifies ([docs/features/identity.md](docs/features/identity.md))         |

Architecture: [docs/architecture.md](docs/architecture.md). Android SDK, emulator and Fake Wallet: [docs/operate/android-dev.md](docs/operate/android-dev.md). Deploy: [docs/operate/deploy.md](docs/operate/deploy.md).

## License

MIT

## Part of Angler

Angler Pocket is part of [Angler](https://www.angler.network). Website: [pocket.angler.network](https://pocket.angler.network). News by Angler: [news.angler.network](https://news.angler.network). Sister projects: [Angler Movers](https://movers.angler.network) and [Angler Fills](https://fills.angler.network). Data by [CoinGecko](https://www.coingecko.com/en/api).
