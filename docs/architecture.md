# Architecture

## Why TypeScript and Hono

The app and the backend are both TypeScript. They parse with the same zod schemas in `packages/shared`, so a field is described once and both sides check it.

The backend is a small JSON API with 25 routes and no database: what it keeps is a cache and the rate-limit counters, in memory. A thin router such as Hono is enough for that. A larger framework would add structure that nothing here uses.

## Components

```
 Android phone (Seeker or emulator)                 Our backend                       External
┌──────────────────────────────────┐   HTTPS    ┌──────────────────────────┐    ┌──────────────────┐
│ apps/mobile (Expo, React Native) │ ─────────▶ │ apps/api (Node, Hono)    │ ─▶ │ CoinGecko API    │
│  - After Hours tab, buy / sell   │            │  - /after-hours          │    │ (onchain, OHLCV, │
│  - wallet connect / sign (MWA)   │            │  - /earnings-events      │    │  categories)     │
│  - portfolio, token, news        │            │  - /portfolio/:wallet    │    ├──────────────────┤
│  - background task + local push  │            │  - /tokens/:mint/...     │ ─▶ │ Angler API       │
│  - two home-screen widgets       │            │  - /news, /alerts, /swap │    │ (or fixtures)    │
└──────────────┬───────────────────┘            │  - /rpc, /health         │    ├──────────────────┤
               │                                │  - TTL cache, demo mode  │ ─▶ │ SEC EDGAR        │
               │ Mobile Wallet Adapter          │  - exchange sessions JSON│    ├──────────────────┤
               │                                └────────────┬─────────────┘ ─▶ │ Jupiter (swap)   │
               ▼                                             │                  ├──────────────────┤
        Wallet app (the wallet of the Seeker,                └────────────────▶ │ Solana RPC       │
        Phantom, the Fake Wallet)                                               └──────────────────┘
```

- `apps/mobile` holds no API key. It knows one URL, `EXPO_PUBLIC_API_URL`, and talks only to `apps/api`. Its Solana
  reads (balances, `.skr` domain, Seeker Genesis Token) go through `POST /rpc`, which forwards JSON-RPC to
  `SOLANA_RPC_URL`, so the RPC provider URL and its key stay on the backend.
- `apps/api` holds the CoinGecko and Angler keys, validates every upstream response with zod, maps it to the
  contract in `packages/shared`, and caches it in memory for `CACHE_TTL_SECONDS` (minutes, not days, per the
  CoinGecko terms).
- `packages/shared` holds the zod schemas of the app-to-backend contract. Both sides parse with the same schema.
- The API describes itself (#298). `apps/api/src/discovery/route-table.ts` lists every route once: its summary, parameters,
  request and response schema (from `packages/shared`) and one curl example. `GET /` (JSON index), `GET /openapi.json`
  (OpenAPI 3.1, the schemas converted with `z.toJSONSchema`) and `GET /llms.txt` (a Markdown guide of about 40 lines) are
  all built from that table, so they cannot drift. A test walks the routes of the app against the table: a route that is
  not in it fails the build. The curl examples and `servers` use `PUBLIC_API_URL`, else the address of the request (the proxy headers only when the rate limit trusts a proxy). `/rpc` and `/swap` are marked `plumbing`: OpenAPI lists them, the index and the guide do not. `GET /stocks/:ticker` is one board entry with its stories
  since the last close, built from the board and the feed with no read of its own; a ticker that is not on the board is a 404.
  An unknown route is a JSON 404 `{error, message, docs}`, and an error that no route handled is a JSON 500. The other
  errors keep their short `{error}` body, which the app parses.

## Data flow

1. The user connects a wallet through Mobile Wallet Adapter. The app gets the public key only.
2. The app calls `GET /portfolio/:wallet`. The backend reads SPL and Token-2022 balances from Solana RPC, prices
   each mint with the CoinGecko onchain token endpoints (network `solana`), and returns holdings, total value and
   24 h change. The price of a tokenized stock is per UI token (the onchain price divided by the Token-2022 multiplier
   that the backend reads from the chain); see [scaled-ui-amount.md](features/scaled-ui-amount.md).
3. The token screen calls `GET /tokens/:mint/ohlcv` (CoinGecko onchain OHLCV of the top pool; for SOL, the deepest pool of
   wrapped SOL whose price is within `NATIVE_COIN_MAX_POOL_GAP_PCT` of the SOL price over all markets, which is also the
   price that SOL is shown at: pools of wrapped SOL against worthless tokens report huge reserves and a wrong price) and
   `GET /tokens/:mint/news`. Each news item carries a price reaction: the price at publication (from OHLCV) and the
   price now.
4. A background task on the phone polls `GET /alerts?wallet=...&since=...`. The backend matches new Angler news to
   the coins the wallet holds and returns the matches with the price move since publication. The same task reads
   `GET /after-hours` and `GET /earnings-events` for the stocks the user follows or holds. The phone shows local
   notifications. This needs no Firebase project, so the released APK works as is. See [alerts](features/alerts.md).
5. The two widgets (Portfolio and After Hours) read the last snapshot that the app stored and refresh it on the widget
   update interval. See [widget.md](features/widget.md).
6. A news link shared into the app goes to `GET /news/first-publication?url=`: the backend looks the link up in an index of
   the last `FIRST_PUBLICATION_WINDOW_HOURS` hours of English Angler news and answers with the earliest publication of the
   story and the move of the stock token since it. It never opens the link. See [share-target.md](features/share-target.md).
7. The stock screen asks `GET /stocks/:ticker/comparison?since=` (two tokenized versions over the window since the
   headline, see [headline-comparison.md](features/headline-comparison.md)) and, while the exchange is closed,
   `GET /stocks/:ticker/next-open` (the experimental estimate, see [gap-model.md](features/gap-model.md)).
8. Smart wallets: `GET /smart-wallets` serves the track records that the Movers API sends (wallets that bought before news,
   and the notes where the price followed), kept for `SMART_WALLETS_TTL_SECONDS` and served stale when Movers fails.
   `GET /smart-wallets/activity?wallets=&since=` reads the buys of the followed wallets from `SOLANA_RPC_URL`
   (`getSignaturesForAddress`, then `getTransaction` of each, a few calls at once, answering 503 `busy` when too many
   wait), keeps the transactions where a token balance of the wallet grew while it gave a stablecoin or SOL, and adds the
   first Angler news about the token after the buy. A wallet that could not be read in full is named in `unavailable`.

Demo mode: when `ANGLER_API_KEY` is empty (or `DEMO_MODE=true`), the backend serves Angler news from fixtures in
`apps/api/fixtures`. One committed script records the fixtures: it picks the tokens from CoinGecko data at record
time and records in the same run the Angler news (coin and equity), the ticker map rows, the CoinGecko prices and OHLCV, and a sample wallet. The fixtures carry the recording time. In demo mode the backend computes market state and moves at that time, not at the clock time, so the recorded news and prices stay consistent. The CoinGecko
onchain endpoints answer 401 without a key, so live mode needs `COINGECKO_API_KEY` (a free Demo key works), next to
`ANGLER_API_KEY` and `SEC_USER_AGENT`; without a key, demo mode serves the recorded CoinGecko data.
`GET /tokens/:mint/news` answers for the tokenized stocks of the After Hours recording too, with the recorded news about their
company (the same items as the feed, tagged with the symbol of the token), like live mode.

Angler lists an item under a coin when its text names the symbol (a horoscope of Jupiter in Leo is listed under JUP), and tags
every item with the coins and companies it is about, each with a confidence. A tag that comes from a symbol found in the text
sits at 0.9; the tags of a model that is sure are 0.95 and more. The backend keeps an item for a coin only when the item has a
tag for that coin at or above `NEWS_MIN_ENTITY_CONFIDENCE` (default 0.95), and an After Hours story only when the company
that Angler names `primary` is at or above it too. The recorders go through the same code, so a new recording follows.

A roundup or a promotion carries the same high confidence for every coin or company it lists, so the floor does not drop it.
An item with more coin tags than `NEWS_MAX_COIN_TAGS` (default 5) is kept for no coin, and one with more equity tags than
`NEWS_MAX_EQUITY_TAGS` (default 3) is no After Hours story ("US MARKET MOVERS" carries 4 equities, a Binance Earn promotion
6 coins). A regional market wrap that tags one company ("Asian shares trade mixed ...") has no count that separates it
from a real story, so it stays.

## After Hours

The headline feature. Issues #30 to #35.

1. Ticker map (#30). CoinGecko lists the tokenized stocks in the category `tokenized-stock` and in issuer categories
   such as `xstocks-ecosystem`. On 8 December that category had 131 coins, for example `nvidia-xstock` (`nvdax`).
   The backend builds the map at run time from this data and caches it in memory for minutes, per the CoinGecko terms.
   It keeps the coins with a Solana platform address. It derives the underlying ticker from the symbol and name
   structure of each issuer. There is no hand list. One ticker can have several tokens; the read picks the most liquid
   one. `pnpm --filter @angler-pocket/api ticker-map-report` builds the map from the live API and prints the counts.

   | 8 December 2026, 15 CoinGecko calls                                                                                   | Coins |
   | --------------------------------------------------------------------------------------------------------------------- | ----: |
   | In the categories `tokenized-stock`, `xstocks-ecosystem`, `ondo-tokenized-assets`, `remora-markets-tokenized-rstocks` |  2042 |
   | Mapped cleanly (Solana mint, ticker from name and symbol)                                                             |   614 |
   | Ambiguous (Solana mint, no ticker can be derived)                                                                     |    11 |
   | No Solana mint                                                                                                        |  1417 |

   The 614 tokens make 490 tickers, and 94 tickers have more than one token (NVDA has five). The 11 ambiguous coins are
   nine Ondo portfolios that are not stocks (`Ondo AI Leaders Portfolio`) and two issuer tokens whose name has no issuer
   structure (`Securitize`, `CURRENC Group Inc.`); the report prints the list.

   The rules are in `apps/api/src/ticker-map/rules.ts`. The CoinGecko name selects the issuer structure: `NVIDIA xStock`,
   `Circle (Ondo Tokenized Stock)`, `NVIDIA rStock`, `Nvidia (Backpack Securities)` or
   `Apple (Securitize Tokenized Stock)`. The symbol loses the issuer suffix: `nvdax` is NVDA, `crclon` is CRCL. A share
   class has a dot: `brk.bx` is BRK.B. The PreStocks and Republic pre-IPO tokens have no listed stock behind them,
   so their categories are not read. The bStocks category (`bstocks-ecosystem`) is not read either: on 8 December none
   of its 121 coins had a Solana mint. The bStocks coins that `tokenized-stock` lists count under no Solana mint.

2. Market state (#31). The calendar source is the maintained Python package `exchange_calendars`, pinned. A committed
   generator script writes the session open and close times of XNYS into a JSON file in `apps/api`, for a rolling
   window around the day of the run. The API reads only that file, so the backend needs no Python at run time, and it
   validates the file at boot. A test fails when the sessions end within 30 days. See
   [market-state.md](features/market-state.md).
3. Scope: US listings only. A ticker is a US listing when its SEC spelling (Angler `BF.B` is SEC `BF-B`) is in the SEC
   file `company_tickers.json`. Only those tickers are matched to tokens. The form of the ticker does not decide: a
   London ticker has a suffix (`LLOY.L`), and a US share class has a dot (`BF.B`). The backend drops the other
   tickers and counts them. The map matches share classes with `.`, `-` or no separator, so a caller must pass SEC
   verified tickers only: `BP.L` and `BPL` have the same key.
4. Feed (#32). `GET /after-hours` reads the Angler news of the last `AFTER_HOURS_WINDOW_HOURS` hours (at least
   `AFTER_HOURS_MIN_IMPORTANCE`, paged by cursor) and keeps the items that have an `equity` entity with the role
   `primary`; its `canonical_id` is the ticker. Angler tags a company as the subject of a story that only mentions it, so the
   headline, the `$TICKER` that leads the post, or the first sentence of the summary must also name it: the ticker in capitals, or the name without its legal
   suffix (`headlineAbout`). That function also cleans the headline (`cleanHeadline`): no wire mark `*`, no `SOURCE -` label,
   no trailing hashtags or ellipsis, one item of a wire line that holds several, and sentence case for a headline in capitals
   or in lower case (the acronyms, names and tickers that the other stories of the feed spell, dotted initials and codes with a digit keep their case; `learnWordCasing`). The wallet news (`/news`, `/tokens/:mint/news`, `/alerts`) cleans its headlines and names its sources the
   same way; its relevance is the coin tag of Angler. `source` is the name that Angler gives, else the platform of a channel
   link (`Telegram`, `X`), else the site of the story link (`publisherOf`). A story counts for the "News" list, the alerts and the widget
   only when it came out after the last close of the exchange; the older ones of the feed stay under "Earlier this week". A ticker counts when the SEC lists it as a US company and the ticker map
   has a Solana token for it. When a ticker has several tokens, the one with the deepest top pool wins. The item has the
   market state at publication and now, `closedAtPublish`, and the last close before publication
   (`closeBeforePublishAt`), which is the reference of `moveSinceClosePct`. The headline move is `moveSinceLastClosePct`: from
   the last close of the exchange at `asOf` (`market.lastCloseAt`, so "since Tue close" on Tuesday night), whatever came before
   the article; the card, the widget and the notification show it, with `moveSincePublishPct` ("since the article") as the
   second number. The stock screen shows these two moves only: the headline one next to the price and `moveSincePublishPct` in the story card.
   `moveSinceClosePct` is no longer shown. `priceAtLastCloseUsd` is the token price on Solana at that last close (the hourly candle that `moveSinceLastClosePct` starts
   from, after the multiplier of that moment; not the exchange close price). The headline move is `(now - priceAtLastCloseUsd) / priceAtLastCloseUsd`
   with `now` the last candle, which can differ a little from `token.priceUsd`, a separate read of the pool. The market state also
   gives the opening bell of the latest session (`market.lastOpenAt`) and the close of the current or next one
   (`market.nextCloseAt`). From them each item carries `moveSessionPct` (the token from that bell to now, or to the close once
   the exchange has closed) and, while the exchange is open, `moveToOpenPct` (from the last close to that bell, the overnight
   move); the price at the bell is the open of the 15 minute onchain candle that starts at the bell (one request for a stock,
   `quarterHourCandle`, kept for the session), read only while the exchange is open and for `AFTER_HOURS_SESSION_MOVE_MINUTES` after
   its close. When that candle is missing or the read fails, both moves are `null` and the app leaves them out; they are never measured
   from the hourly candle that holds the bell. Demo mode records hourly candles only, so its feed has no session moves. The other moves come from the hourly CoinGecko
   onchain candles of the token's top pool, and are `null` when the candles do not cover the instant. It adds the pool
   liquidity in USD and the mint. The prices are per UI token ([scaled-ui-amount.md](features/scaled-ui-amount.md)). News that came out while the exchange was open is left out of the feed (the log counts it), so every item has `closedAtPublish: true`. The contract is
   `afterHoursFeedSchema` in `packages/shared`; the app shows the CoinGecko attribution under the data. An item whose
   publication time is outside the generated sessions is dropped and counted, not a failure of the feed. The SEC list
   is kept in memory for hours; the SEC wants a declared `SEC_USER_AGENT`. Demo mode replays `fixtures/after-hours.json`
   at its recording time (`asOf`), so the market state and the prices stay as recorded.
   A story whose token has no move since the last close (no top pool, or one with no candle at that time) is left out
   of the feed and counted in the log: its card would say nothing about the chain. The feed is newest first.
   A stock without a reliable price is not flagged, it is gone: the stock guard (`apps/api/src/stock-guard`) removes it
   from the feed (so from the alerts and the widget, which read the feed) and the swap route refuses its mint. Two rules,
   independent of each other: the top pool holds less than `AFTER_HOURS_LIQUIDITY_FLOOR_USD` (or its reserve is unknown),
   or the pool price per share is more than `AFTER_HOURS_MAX_REFERENCE_GAP_PCT` percent from the all-venue price of the
   same stock (CoinGecko RWA data, `/rwas/markets`, found by ticker in `/rwas/list` at run time; behind
   `createRwaReference`). A gap above `AFTER_HOURS_NOTE_REFERENCE_GAP_PCT` that is under that limit keeps the stock and puts the
   all-venue price, the gap (our calculation) and a `gapNoted` flag in the item as `allVenues`. A read that fails is not a
   verdict. A stock that has no all-venue price, or a ticker that two stocks share in the RWA list, is decided by the pool depth alone. When the
   snapshots or the reference prices cannot be read (rate limit, outage), no stock is listed as unreliable: the feed leaves
   out the stocks it could not read, applies the depth rule to the others, and is kept for `AFTER_HOURS_DEGRADED_TTL_SECONDS`
   only; the swap route answers `502 upstream_unavailable`, which the app words as a retry, and builds no quote. Each stock removed is logged with its prices and counted in the
   summary line of the feed. The feed lists the stories of removed stocks in `unreliable` (`id`, `ticker`, `company`,
   `reason`: `thin_pool` or `price_gap`), so a link to one of them shows "No reliable price on Solana right now" instead of
   a price, a chart and Buy. Demo mode has no all-venue price in its recording, so it applies the depth rule only and `allVenues` is null.
   `GET /stocks/{ticker}/venues` gives the top three venues of a stock with their 24h volume (`/rwas/{id}/tickers`, Basic plan
   and above; with a Demo key `venues` is null and the stock screen leaves the list out). `GET /stocks/{ticker}/versions`
   (#311) lists every token of the ticker that the ticker map holds (Solana mints, the ones the app can quote): issuer,
   pool price per share, `gapPct` to the all-venue price (our calculation), 24h volume (`volume_usd.h24` of the token read that
   already gives the price and the liquidity) and the liquidity of the top pool, the deepest first. It reads the map, the
   snapshots and the reference price that the board and the stock guard read, so it asks CoinGecko for nothing new. Tokens of the
   same stock on other chains are not listed (the ticker map keeps Solana mints only). The stock screen shows them in a table
   under the venues and marks the cheapest version whose pool holds `STOCK_VERSION_MIN_LIQUIDITY_USD`; a tap opens the quote of
   that mint (`/swap/<ticker>?by=ticker&mint=<mint>`).
   `GET /after-hours/board` (`after-hours/board/board.ts`) lists every stock of the ticker map that passes the same guard and has a
   move since the last close: the deep pools first (`BOARD_DEEP_POOL_USD` and no gap note, `after-hours/board/board-order.ts`, flag
   `deepPool`), then the smaller pools, each group by the largest move: price now, the price at the close, the series from the close to now
   (`BOARD_SPARKLINE_POINTS` at most, thinned from the hourly candles of the feed), the liquidity, the count of feed stories
   since the close, and `allVenues`. It is a `createRefreshing` value: shared by all clients, served stale while it builds,
   and kept for `AFTER_HOURS_CACHE_TTL_SECONDS` (`AFTER_HOURS_DEGRADED_TTL_SECONDS` when candles or snapshots failed).
   `GET /stocks/search?q=` searches the whole map by ticker and company name (`STOCK_SEARCH_LIMIT` results).
   The same guard stands in front of the other places that put a move next to a stock price. `/news` and `/alerts` of a held
   tokenized stock give the news without a reaction when the stock has no reliable price or the check could not be
   made (`createPriceCheck`; a token that is not a stock is not checked). `/earnings-events` starts no event for such a
   stock, and none while the reference prices cannot be read, because a missing event is safe and a wrong one is not.
   `thinLiquidity` stays in the item as the constant `false` so the apps of release v0.1.0 still parse the feed.
5. App (#33, #34, #35). The After Hours tab is the first tab. Buy and sell get a swap transaction from an aggregator
   through the backend and sign it in the wallet with Mobile Wallet Adapter. The notification and the widget view
   extend the news alert task and the portfolio widget.
6. Earnings events (#37; the app shows them as the earnings night notification, see [alerts.md](features/alerts.md)). No free forward earnings calendar allows showing its data to
   other users, so the API reads what the SEC publishes after the fact. `GET /earnings-events?tickers=NVDA,CRM` takes
   the followed or held tickers. A ticker that has no Solana token in the ticker map costs nothing; for the others the
   API reads the recent filings of the company (`company_tickers.json` gives the CIK, `data.sec.gov/submissions` the
   filings, kept in memory for 5 minutes). An 8-K with item 2.02 is the earnings release. When EDGAR accepted it while
   the exchange was closed (after the close, before the open, a weekend or a holiday), an earnings event runs from that
   time until the next open. The event has the filing link, the most liquid token, the price of the token at the release
   (the open of the candle that holds the release) and its move on Solana since then (to the latest close). A release of
   the last 24 hours is priced from 15 minute candles, an older one from hourly candles. The SEC client spaces its
   requests (`SEC_REQUEST_GAP_MS`), under the 10 requests per second that the SEC allows, refuses a request that would
   wait longer than `SEC_MAX_WAIT_MS` (503 `busy`), and shares the company list with the After Hours feed. A ticker whose
   filings could not be read is named in `unavailable`, so the app does not read "no event" as "no release"; when every
   ticker fails the answer is 502. Demo mode replays `fixtures/earnings.json`: no company needs to report on the night
   of the recording, so the recorder takes the newest release of the last 6.9 days whose token moved in the hour after
   it, and records the events under way then (`asOf` is that time, and the token prices are the ones of the candles at
   that time).

### App screens (#33)

- `index` (the first tab) is the After Hours feed, from `GET /after-hours` through the typed API client. The detail screen is `after-hours/[id]`: it finds the story in the cached
  feed by id, so nothing but the id travels through the route. It reuses the token chart and the OHLCV route of
  `/tokens/:mint/ohlcv`. Portfolio has its own tab route `portfolio`.
- The next open is shown in the time zone of the device. In demo mode the market state is the state of the recording, so each state also says "Recorded data, as of ...". A story that came out while the exchange was closed carries a "Came out after the Fri close" tag (the weekday of that close), and the first move names the close it starts from.
- Follow is a list of tickers in local storage (`angler-pocket.following`). The alerts and the widget read it.
- Buy and Sell open the swap screen (`swap/[id]`, #34); see Buy and sell below.
- Alerts and widgets for followed or held stocks: see `docs/features/alerts.md` and `docs/features/widget.md`.
- The "Demo data" chip comes from `useApiHealth`, the same hook as the wallet header.

### Buy and sell (#34)

- **Aggregator.** The backend calls the Jupiter Swap API v2 (`api.jup.ag/swap/v2`): one `GET /order` with the wallet as
  `taker`, which returns the quote and the unsigned transaction together. `excludeRouters=jupiterz` leaves out the JupiterZ
  market makers (a gasless order has a maker as fee payer and signer, which Phantom and Seeker refuse); Metis, Dflow and OKX
  stay. The backend checks the transaction too: a version 0 message, the wallet as the first account and the only signer.
  `/order` works without a key at 30 requests a minute; `JUPITER_API_KEY` (free) raises that. The `lite-api.jup.ag` host does
  not serve v2. When the wallet cannot pay, the order has no transaction and says why (`errorCode` 1 and 2); the route
  answers `422 insufficient_sol`, or `422 insufficient_funds` with the quote of the order in the body (`quote`), so the app can show what the swap would cost; the refusal stays and no transaction is handed out. `/order` charges Jupiter's own fee (10 bps in the order of
  8 December 2026), which is in the quoted amounts.
- **Demo mode hands out no transaction.** Without live sources `POST /swap` answers a quote at the recorded price of the stock
  (`demo/swap-quote.ts`: it asks neither Jupiter nor the chain) with `transaction: null` and `priceImpactPct: null` (the screen says "Not measured in demo mode"). The swap screen shows that quote, a note
  "Demo mode: no swap is sent" and a Confirm button that is off, so nobody can spend real money from a demo.
- **The transaction for the wallet.** Phantom refuses to sign what it cannot simulate, what another account pays for or signs,
  and what has no explicit limits ("This dApp could be malicious"). Our Angler Terminal found this recipe, and the backend
  applies it to the transaction of every swap (`swap/wallet-transaction.ts`): (1) it **simulates** the transaction on our RPC
  at the 1.4M unit ceiling (`sigVerify` off, blockhash replaced); a route that would fail answers `422 route_refused`, and the
  program's own reason goes to the log, not to the app. (2) It sets **`SetComputeUnitLimit`** to the units used plus 15% and
  20,000, never under the limit of the route, at least 200,000 (the wallet adds guard instructions), at most 1.4M; and
  **`SetLoadedAccountsDataSizeLimit`** to the loaded size plus 25% and 16 KiB, at least 1 MiB (an xStock swap loads 7 to 15 MB,
  so the default would not do either way). (3) It sets **`SetComputeUnitPrice`** to the 75th percentile of
  `getRecentPrioritizationFees` on the writable accounts of the swap, at least `SWAP_MIN_PRIORITY_MICROLAMPORTS` and so that the
  limit times the price stays under `SWAP_MAX_PRIORITY_LAMPORTS`. A transaction that pays only the base fee was dropped on busy
  slots. Only the three instructions that the backend sizes are replaced; any other compute budget instruction of the route (the
  heap frame) stays. The transaction with its limits and fee is **simulated once more** before it is offered: a wallet that has the
  SOL for the route but not for the fee on top is answered `422 insufficient_sol`, and a transaction over 1,232 bytes with its
  limits is refused. A transaction of Jupiter that cannot be read is an outage of Jupiter (`502`), not a crash. The cap on the
  priority fee wins over the floor, and the config refuses a cap that the floor would break at 1.4M units. The transaction is
  rebuilt from the decompiled message with the address lookup tables of the route, with the same
  blockhash. The wallet then signs and sends it. `minContextSlot` is the slot of our simulation.
- **Route.** `POST /swap` takes `{ taker, mint, side, amount }` (`swapRequestSchema` in `packages/shared`). The amount is in
  the units a wallet shows, for the token that is spent (USDC on a buy, the stock on a sell). It answers with the quote
  (amounts in the same units, price impact in percent, a `highPriceImpact` flag, the venues of the route), the unsigned
  base64 transaction, `ttlSeconds` and `minContextSlot`. The app counts `ttlSeconds` from the moment the answer arrives, on
  the monotonic clock of the phone, and checks it again when the user taps sign.
- **Mint rules.** The backend reads each mint account from the chain (`getAccountInfo`, `jsonParsed`), so no decimals list is
  in code. An address that is not a mint is refused (`unknown_mint`). The xStocks are Token-2022 mints with a **scaled UI
  amount** (a multiplier of about 1.003, which moves with corporate actions): a wallet shows `raw x multiplier / 10^decimals`
  (the prices of this amount are in `docs/features/scaled-ui-amount.md`).
  The backend converts the typed amount to the raw amount with that multiplier, rounding down, so the whole balance that a
  wallet shows can be sold. The multiplier of a scaled mint is read again when the saved one is a minute old. A mint with a
  transfer fee, a transfer hook that has a program, or a pause is refused (`unsupported_mint`), because the quoted amount
  would not be the amount that moves. The other extensions of the xStocks (permanent delegate, confidential transfer, default
  account state) change no swap amount. The cache of mints is bounded (`SWAP_MINT_CACHE_SIZE`, the mint used longest ago
  goes first). The route accepts only the mints of the ticker map of #44 (the same map as the After Hours feed; in demo mode the
  mints of the recording), and refuses any other with `422 unsupported_mint` before it reads the chain or asks Jupiter.
  USDC is the quote token of the backend, not a mint to ask for.
- **Limits.** A quote with a price impact above `SWAP_MAX_PRICE_IMPACT_PCT` is refused; from `SWAP_WARN_PRICE_IMPACT_PCT` it
  is sent with `highPriceImpact`, and the app adds "A smaller amount costs less." to the cost warning when the impact explains the whole gap between the price per share and the price on the stock screen. The impact itself is a row under Details. A 400 of Jupiter is "no route" only for the
  text it uses for that (`No routes found`); any other 400 is an outage. `/swap` has its own counter per client
  (`RATE_LIMIT_SWAP_MAX_REQUESTS`) and the whole backend has a cap on calls to Jupiter (`JUPITER_MAX_CALLS_PER_MINUTE`, below
  the quota of the plan); past it the answer is `429 busy` with `Retry-After`.
- **Terms.** Clause 8.4 of the Jupiter SDK and API License Agreement asks for the message "Powered by Jupiter", and clause
  2.3 asks for the name of the API in use and calls "Jupiter" alone misleading. The quote shows "Powered by Jupiter · Swap
  API v2", and the README names the service under the third-party services. The labelling page of Jupiter (developers.jup.ag,
  Brand Kit) asks for the label "Metis" only for the self-hosted Metis Swap API binary. We call the hosted Swap API v2
  (`/order`), where Metis is one of several routers, so "Metis" would name the wrong thing. The wording of clause 2.3 was
  checked on 9 December 2026; look at it again if Jupiter changes the guidance.
- **Signing.** The app decodes the transaction, checks that its fee payer (the first account) is the connected wallet, and
  calls `signAndSendTransaction` of Mobile Wallet Adapter. The wallet shows it, signs it and sends it. The backend holds no
  key and sends nothing. A cancelled prompt is quiet (it is told by the code of the Mobile Wallet Adapter error, not by its
  text). The app checks the balance of the token that is spent, from the portfolio, before it lets the user sign.
- **Test without money.** `pnpm --filter @angler-pocket/api simulate-swap` picks a stock from CoinGecko data (category
  `xstocks-ecosystem`), picks wallets from the CoinGecko top holders of USDC and of the stock, builds a real buy and a real
  sell, and runs `simulateTransaction` with `sigVerify: false` and `replaceRecentBlockhash: true`. It sends nothing.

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
| Exchange calendar    | `exchange_calendars` 4.13.4 (Python), run with `uv`                                  | Development tool only: a committed script generates the session JSON. The runtime stays Node. Maintained calendars, so no hand-written holiday list.                                                                                      |

Chart: `victory-native` 42.0.1 on `@shopify/react-native-skia` 2.14.0 (the version Expo SDK 58 pins; `lightweight-charts`
is web only). `victory-native` 44 is the latest, but 43 and later need the renamed `react-native-skia` 2.15.5 or newer,
which Expo SDK 58 does not bundle. 42.x is the newest line that works with the Expo pin. The token screen draws a line
on the close price, not candles, because a line reads better at phone width.

Widgets: `react-native-android-widget` 0.26.1. Background work and local notifications: `expo-background-task` and
`expo-notifications` (Expo SDK 58). The swap aggregator is Jupiter; see Buy and sell.

## Design

The look comes from Angler News and Angler Terminal: the `--app-*` color tokens (light and dark), the Sora type
face, up and down colors `rgb(38 166 154)` and `rgb(239 83 80)`, and the chart style. They live in
`apps/mobile/src/global.css` as Tailwind 4 theme variables. Components are rebuilt natively; nothing is a web view.

The price charts of the stock and token screens take the theme values of the Angler chart library
(`apps/mobile/src/components/chart/price-chart-theme.ts`); the library itself draws with WebGL in a browser, so its values are
ported, not the library. The line is the accent at 1.5 px with round caps and an accent area at 12 %, on the card. The
grid is the library's (`rgba(255,255,255,0.045)` dark, `rgba(3,12,21,0.055)` light), the crosshair is the muted colour
at 55 %, the close line is dashed `3 3` in the strong hairline, and the price under the finger sits in a chip of the
strong hairline. A price scale runs down the right side: three to five round prices (steps of 1, 2, 2.5 or 5 times a
power of ten, `apps/mobile/src/lib/chart/price-scale.ts`) in faint 11 px Sora with tabular digits, and the grid lines run at
the same prices. The last price sits in an accent chip on the scale. On the stock screen the close price sits in a chip
of the strong hairline on the scale, at the height of its dashed line, or just past the last-price chip when the two
would overlap (`apps/mobile/src/lib/chart/price-chart-layout.ts`). A scale price a chip would cover is left out. The chart
library draws the grid lines at the scale prices and clips what it draws for the plot to the plot, so the labels and
chips are drawn with Skia Paragraph in its `renderOutside` pass, which covers the room at the right. Up and down colours
mean a direction only: the move in the text and the row sparklines of Markets.
