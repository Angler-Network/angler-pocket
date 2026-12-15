# Deploying the API

The backend (`apps/api`) is one Node process. It keeps its data in memory (a short cache and the rate limit counters), so
it needs no database and no volume. Run one instance: two instances would each keep their own cache and counters.

## Image

GitHub Actions builds the image on a GitHub-hosted runner on every push to `main`
(`.github/workflows/publish-api-image.yml`) and pushes it to GHCR. Do not build it on the host.

- `ghcr.io/angler-network/angler-pocket-api:main`: the latest `main`.
- `ghcr.io/angler-network/angler-pocket-api:sha-<short commit>`: a fixed build, to pin or roll back.

A package that GHCR creates on the first push is private. It is set to public after that push; until then the host
must run `docker login ghcr.io` with a token that can read packages.

```bash
docker pull ghcr.io/angler-network/angler-pocket-api:main
docker run -d --name angler-pocket-api -p 8787:8787 --env-file api.env ghcr.io/angler-network/angler-pocket-api:main
```

- Node 24.23.0 slim (an exact version, so a rebuild gives the same base; raise it on purpose), runs as the unprivileged `node` user, no build step (`tsx` runs the TypeScript sources).
- The recorded fixtures (`apps/api/fixtures`) and the market sessions (`apps/api/data`) are in the image, so demo mode works without any other file.
- The image is about 130 MB. The process used about 100 MB of memory when idle in demo mode; give the container 256 MB
  and let it grow with the cache (`CACHE_TTL_SECONDS`) and the number of tokens per wallet (`PORTFOLIO_MAX_TOKENS`).
- `GET /health` also reports `commit`, the commit the image was built from (build argument `GIT_COMMIT`, set by the
  publish workflow), so a deploy can be checked against `main`.
- `HEALTHCHECK` calls `GET /health` on `PORT` every 30 seconds. `/health` answers `{"status":"ok","demo":true|false,"commit":"<sha>"|null}`
  and is not rate limited.
- The listening port is `PORT` (default 8787 in the image). Put a TLS terminating reverse proxy in front: the release
  APK refuses a backend that is not `https://`.

## Environment

Set these in the host's secret store, not in the image. Values are in `apps/api/.env.example`; a name marked with `*`
is required.

| Name                                                                                                                                                                                                                                                                                | Meaning                                                                                                                                                                                                                    |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PORT` \*                                                                                                                                                                                                                                                                           | Listening port                                                                                                                                                                                                             |
| `PUBLIC_API_URL`                                                                                                                                                                                                                                                                    | The address clients reach the API at, for `GET /llms.txt` and `GET /openapi.json`. Unset, they use the address of the request (and `X-Forwarded-Proto` and `X-Forwarded-Host` when `RATE_LIMIT_PROXY_HOPS` trusts a proxy) |
| `COINGECKO_BASE_URL` \*, `COINGECKO_PLAN` \*, `COINGECKO_API_KEY`                                                                                                                                                                                                                   | CoinGecko host, plan (`demo` or `pro`, it must match the host) and key                                                                                                                                                     |
| `ANGLER_BASE_URL` \*, `ANGLER_API_KEY`                                                                                                                                                                                                                                              | Angler news API                                                                                                                                                                                                            |
| `SOLANA_RPC_URL` \*, `RPC_TIMEOUT_MS` \*                                                                                                                                                                                                                                            | Solana RPC for `/rpc`, the balances, the multipliers of tokenized stocks and the mints of a swap                                                                                                                           |
| `CACHE_TTL_SECONDS` \*, `MINT_MULTIPLIER_TTL_SECONDS`, `MINT_MULTIPLIER_STALE_SECONDS`, `UPSTREAM_TIMEOUT_MS`                                                                                                                                                                       | Cache time, multiplier cache time and timeout for upstream calls                                                                                                                                                           |
| `FIRST_PUBLICATION_WINDOW_HOURS`, `FIRST_PUBLICATION_MAX_PAGES`, `FIRST_PUBLICATION_REFRESH_SECONDS`, `FIRST_PUBLICATION_OVERLAP_MINUTES`                                                                                                                                           | The news window that a shared link is looked up in, the page cap of its read, how often it is read again and how far before the last read it starts (see `share-target.md`)                                                |
| `PORTFOLIO_MIN_VALUE_USD`, `PORTFOLIO_MIN_LIQUIDITY_USD`, `PORTFOLIO_MAX_TOKENS`, `NEWS_MAX_MINTS`, `NEWS_LANGUAGES`, `NEWS_MAX_AGE_DAYS`, `NEWS_MIN_ENTITY_CONFIDENCE`, `NEWS_MAX_COIN_TAGS`, `NEWS_MAX_EQUITY_TAGS`, `ALERTS_MIN_IMPORTANCE`                                      | Dust rules, caps, the news alert threshold, the tag confidence floor and the roundup caps                                                                                                                                  |
| `RATE_LIMIT_WINDOW_SECONDS`, `RATE_LIMIT_MAX_REQUESTS`, `RATE_LIMIT_RPC_MAX_REQUESTS`, `RATE_LIMIT_MAX_CLIENTS`, `RATE_LIMIT_PROXY_HOPS`                                                                                                                                            | Per client rate limit, see below                                                                                                                                                                                           |
| `JUPITER_BASE_URL`, `JUPITER_API_KEY`, `SWAP_QUOTE_MINT`, `SWAP_SLIPPAGE_BPS`, `SWAP_MAX_PRICE_IMPACT_PCT`, `SWAP_QUOTE_TTL_SECONDS`                                                                                                                                                | Buy and sell of a stock token, see below                                                                                                                                                                                   |
| `AFTER_HOURS_CACHE_TTL_SECONDS`, `AFTER_HOURS_LIQUIDITY_FLOOR_USD`, `AFTER_HOURS_MAX_REFERENCE_GAP_PCT`, `TICKER_MAP_TTL_SECONDS`, `STABLECOIN_CATEGORIES`, `STABLECOIN_TTL_SECONDS`, `NATIVE_COIN_MAX_POOL_GAP_PCT`, `NATIVE_COIN_POOL_TTL_SECONDS`, `COINGECKO_USAGE_LOG_SECONDS` | How long the shared CoinGecko reads are kept, and the usage log, see below                                                                                                                                                 |
| `SEC_USER_AGENT`, `SEC_BASE_URL`, `SEC_DATA_BASE_URL`, `SEC_TICKERS_TTL_SECONDS`, `SEC_SUBMISSIONS_TTL_SECONDS`, `SEC_REQUEST_GAP_MS`, `SEC_MAX_WAIT_MS`                                                                                                                            | SEC EDGAR: the US listings and the earnings filings; the User-Agent names a contact, and live mode needs it                                                                                                                |
| `MOVERS_BASE_URL`, `SMART_WALLETS_TTL_SECONDS`, `SMART_WALLETS_MAX`, `SMART_WALLETS_PAGE_SIZE`                                                                                                                                                                                      | The Movers API that the smart wallet track records come from, and how long they are kept                                                                                                                                   |
| `SMART_WALLETS_LOOKBACK_HOURS`, `SMART_WALLET_NEWS_WINDOW_HOURS`, `SMART_WALLET_MIN_BUY_USD`                                                                                                                                                                                        | How far back the activity feed may read, how long after a buy its news counts, and the smallest buy shown (USD)                                                                                                            |
| `WALLET_ACTIVITY_MAX_SIGNATURES`, `WALLET_ACTIVITY_CACHE_SECONDS`, `WALLET_ACTIVITY_TX_CACHE_SECONDS`, `WALLET_ACTIVITY_RPC_CONCURRENCY`, `WALLET_ACTIVITY_MAX_PENDING_CALLS`                                                                                                       | The transactions read for a wallet, how long a read is cached (the list, and each transaction), the RPC calls that run at once, and the number running or waiting past which the route answers 503 busy                    |
| `GAP_LOG_URL`, `GAP_LOG_TTL_SECONDS`, `GAP_LOG_LOOKBACK_DAYS`, `GAP_GRADE_WINDOW_HOURS`                                                                                                                                                                                             | The track record of the next open estimates, read from the `gap-log` branch, see [gap-log.md](../features/gap-log.md)                                                                                                      |
| `AFTER_HOURS_NEWS_LIMIT`, `AFTER_HOURS_MAX_PAGES`, `AFTER_HOURS_MIN_IMPORTANCE`, `AFTER_HOURS_WINDOW_HOURS`                                                                                                                                                                         | How much news the feed reads: at most this many items over at most this many pages, from the last N hours (168 at most), at or above this importance                                                                       |
| `AFTER_HOURS_DEGRADED_TTL_SECONDS`, `AFTER_HOURS_SESSION_MOVE_MINUTES`, `AFTER_HOURS_NOTE_REFERENCE_GAP_PCT`                                                                                                                                                                        | How long a feed built with failed candles is kept, the candle size of the open-session move, and the gap to the all-venue price at which a stock carries both prices                                                       |
| `BOARD_DEEP_POOL_USD`, `BOARD_SPARKLINE_POINTS`, `STOCK_SEARCH_LIMIT`                                                                                                                                                                                                               | The deep pool level of the board, the points of a sparkline and the results of a stock search                                                                                                                              |
| `SWAP_WARN_PRICE_IMPACT_PCT`, `SWAP_MIN_PRIORITY_MICROLAMPORTS`, `SWAP_MAX_PRIORITY_LAMPORTS`, `SWAP_MINT_CACHE_SIZE`                                                                                                                                                               | The price impact that shows a warning, the priority fee bounds, and the mint decimals cache (see below)                                                                                                                    |
| `GAP_BUCKET_EDGES_HOURS`, `GAP_MIN_SAMPLES`, `GAP_TEST_SHARE`, `GAP_RANGE_LOW_PCT`, `GAP_MAX_ABS_MOVE_PCT`, `GAP_HISTORY_DAYS`, `GAP_FIT_REQUEST_GAP_MS`                                                                                                                            | The fit of the next open model, used by `fit-gap-model` only, see [gap-model.md](../features/gap-model.md)                                                                                                                 |
| `LANDING_*`, `DEMO_VIDEO_URL`                                                                                                                                                                                                                                                       | The landing page: host, release source, links, the stocks and cards it shows, the exchange clock of its phones and the demo video. All have defaults; see [landing.md](landing.md)                                         |
| `GIT_COMMIT`                                                                                                                                                                                                                                                                        | The commit that `GET /health` reports. The publish workflow sets it as a build argument; unset, `commit` is `null`                                                                                                         |
| `DEMO_MODE`                                                                                                                                                                                                                                                                         | `true` serves the recorded fixtures, `false` forces live mode                                                                                                                                                              |

The API refuses to start with a missing or malformed value and names the fields, not their values.

### Demo and live mode

- **Demo** (`DEMO_MODE=true`, or no `ANGLER_API_KEY`): news, portfolio, prices and charts come from the recorded
  fixtures, for every wallet address. No CoinGecko key is needed, and `/rpc` is still proxied to `SOLANA_RPC_URL`.
  The log says `demo mode`, and `/health` says `"demo":true`.
- **Live** (`DEMO_MODE=false`, or an `ANGLER_API_KEY` is set): needs `ANGLER_API_KEY`, `COINGECKO_API_KEY` and `SEC_USER_AGENT`. The
  demo mode is on whenever `DEMO_MODE` is unset and the Angler key is empty, so set `DEMO_MODE=false` on a live host to
  make a missing key a start error instead of a quiet demo.

### Rate limit

Each client gets `RATE_LIMIT_MAX_REQUESTS` requests per `RATE_LIMIT_WINDOW_SECONDS` on every route, so a route added
later is limited too. Two routes are different: `/health` is not limited, and `/rpc` has its own counter with
`RATE_LIMIT_RPC_MAX_REQUESTS`, because each request there costs a call to the paid Solana RPC. The answer to a client
over the limit is `429` with `Retry-After`. The counters are in memory and reset on restart.

The client is the socket address. An IPv6 client is counted by its /64 prefix, because one subscriber can use every
address in it. At most `RATE_LIMIT_MAX_CLIENTS` clients are tracked for each counter; past that, the window that ends
first is dropped.

Behind a reverse proxy every request has the proxy's address, so set `RATE_LIMIT_PROXY_HOPS` to the number of proxies
that append to `X-Forwarded-For` (1 for one proxy): the client is then the address that the nearest proxy saw, and what
the client wrote before it is ignored. Do not set it when the API can be reached without the proxy, because then a
client could choose its own address. If the header has fewer entries than `RATE_LIMIT_PROXY_HOPS`, or the address is not
known, the request is not counted and the log says so once. A shared counter would let one caller block everyone.

### CoinGecko call rate

One CoinGecko key (500,000 calls a month, about 690 an hour on average) is shared by every instance, so the API counts
what it uses. In live mode it writes one line each `COINGECKO_USAGE_LOG_SECONDS` (60; 0 turns it off) in which there was a
call, with counts only (no key, no address):

```text
coingecko calls in 60s: 23 | by origin: GET /after-hours=14 GET /news=5 GET /portfolio/:address=4 | by endpoint: /onchain/networks/solana/pools/:address/ohlcv/hour=11 ...
```

An origin is a route, or a read that no request waits for: `ticker-map` (the map of tokenized stocks), `stablecoins` (the
stablecoin set) and `solana-mints` (the list of Solana mints that both read). Nothing runs without a request: a cache that
has expired is read again by the next request that needs it (the old value is served meanwhile), so an idle API makes no
call and logs nothing.

What a call costs, measured on the live API on 8 December 2026:

| Read                                           | Calls                                                                                                                                                                            | Repeats                                             |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| After Hours feed (`/after-hours`)              | 15 (10 of them candle series, one per token in the feed; one is the all-venue price read of the stock guard)                                                                     | at most once per `AFTER_HOURS_CACHE_TTL_SECONDS`    |
| Board (`/after-hours/board`)                   | about 100 on 12 December 2026: 2 for each 30 mints of the map (42), 1 candle series for each of the 56 stocks above the floor (shared with the feed), 1 for the all-venue prices | at most once per `AFTER_HOURS_CACHE_TTL_SECONDS`    |
| RWA list (the RWA id of each ticker)           | 1                                                                                                                                                                                | once per `TICKER_MAP_TTL_SECONDS`                   |
| Venues of a stock (`/stocks/{ticker}/venues`)  | 1 (`/rwas/{id}/tickers`, Basic plan and above)                                                                                                                                   | per stock, once per `AFTER_HOURS_CACHE_TTL_SECONDS` |
| Ticker map (one read of each category)         | 14                                                                                                                                                                               | once per `TICKER_MAP_TTL_SECONDS`                   |
| Stablecoin set (2 pages of the category)       | 2                                                                                                                                                                                | once per `STABLECOIN_TTL_SECONDS`                   |
| List of Solana mints (shared by the two above) | 1                                                                                                                                                                                | once per `TICKER_MAP_TTL_SECONDS`                   |
| News of a wallet (`/news`, `/alerts`)          | 2 for all its tokens, and one candle series per token with news                                                                                                                  | per wallet, once per `CACHE_TTL_SECONDS`            |
| Portfolio of the sample wallet                 | 4                                                                                                                                                                                | per wallet, once per `CACHE_TTL_SECONDS`            |
| Earnings events                                | 0 when no release is under way; with one, 2 for the snapshots of its tokens and a candle series for each                                                                         | per token, once per `CACHE_TTL_SECONDS`             |
| Swap                                           | 0 (it reads the map and Jupiter); 2 when the stock guard has no snapshot and no all-venue price of the stock                                                                     | per mint, once per `CACHE_TTL_SECONDS`              |

Measured per hour with one request a minute to each of `/after-hours`, `/earnings-events` (3 tickers), `/news` (2 tokens),
`/portfolio` (the sample wallet) and `/swap`, in 11 to 13 minute runs of the live API with the counter above:

| Settings                                                                                                                                          | Calls per hour |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| Before this change (every cache 60 s, map 600 s, the swap route with a map of its own)                                                            | 1560           |
| One map for the feed, the earnings events and the swap, one list of mints; the old times                                                          | 1482           |
| The defaults now: map and stablecoin set 3600 s, feed 300 s (`TICKER_MAP_TTL_SECONDS`, `STABLECOIN_TTL_SECONDS`, `AFTER_HOURS_CACHE_TTL_SECONDS`) | 725            |

The key allows about 690 calls an hour on average, so the third row is about the limit for this one use of one request a
minute per route; the news and the portfolio of each wallet add to it (see below). The feed was the largest cost, and it
does not depend on the number of clients: it was built once a minute as long as anyone asked (840 calls an hour), and
with 300 seconds it is 168. The moves in it come from hourly candles, and the map and the stablecoin set are served stale
while they are read again, so the longer times show no difference to a user. The news of a wallet used to cost 2 calls
per token (a wallet of 11 tokens: 23 calls, now 3). The calls per wallet grow with the number of different wallets that
ask within `CACHE_TTL_SECONDS`, so raise that if the use is high.

### Buy and sell

`POST /swap` takes `{ taker, mint, side, amount }` and answers with a quote and an unsigned transaction from the Jupiter
Swap API v2 (one `GET /order`). The backend signs nothing and holds no wallet: the app signs the transaction in the
user's wallet through Mobile Wallet Adapter, and the wallet sends it. A buy spends `SWAP_QUOTE_MINT` (USDC); a sell spends
the stock token for it. The backend refuses a quote whose price impact is above `SWAP_MAX_PRICE_IMPACT_PCT`.

Jupiter answers without a key at 30 requests a minute for the whole backend (a quote is one `/order` request, so that is 30 quotes a minute). Set
`JUPITER_API_KEY` (free, from developers.jup.ag) for 60 a minute or more, and raise `JUPITER_MAX_CALLS_PER_MINUTE` to
match; past that cap `/swap` answers `429 busy`. The key stays on the backend. `/swap` has its own counter per client
(`RATE_LIMIT_SWAP_MAX_REQUESTS`, 6 by default, below the general limit).

## Release APK

In CI, the `release-apk` workflow (Actions, run it with a tag such as `v0.1.0`) builds the signed APK on a GitHub-hosted
runner with the keystore from repository secrets (`ANGLER_KEYSTORE_BASE64`, `ANGLER_KEYSTORE_PASSWORD`,
`ANGLER_KEY_ALIAS`, `ANGLER_KEY_PASSWORD`) and the backend URL from the repository variable `LIVE_API_URL`, and attaches
it to a draft GitHub release. Locally, `apps/mobile/scripts/build-release-apk.sh` (also `pnpm --filter @angler-pocket/mobile android:release`) builds a signed
release APK. It needs Node, a JDK and the Android SDK (see `docs/operate/android-dev.md`). Set these in the shell, not in a file
of the repository:

| Name                                                                                          | Meaning                                  |
| --------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `EXPO_PUBLIC_API_URL`                                                                         | `https://` URL of the deployed API       |
| `ANGLER_KEYSTORE_FILE`, `ANGLER_KEYSTORE_PASSWORD`, `ANGLER_KEY_ALIAS`, `ANGLER_KEY_PASSWORD` | Your keystore, its key alias and secrets |

The script stops before it builds if a name is missing or the URL is not `https://`. The app also refuses to start
from a release bundle with an `http://` backend, because Android blocks cleartext traffic outside debug builds.
Gradle reads the keystore settings from the environment (`plugins/with-release-signing.js`), so no key is written to the
generated `android/` folder. The APK is `apps/mobile/android/app/build/outputs/apk/release/app-release.apk`. It holds the arm64-v8a build only
(`reactNativeArchitectures` in `app.json`; v0.1.0-rc1 held every ABI and was 197 MB). The workflow sets `EXPO_PUBLIC_SAMPLE_WALLET` from `apps/api/fixtures/portfolio/wallet.json` (the wallet the recorder picked from CoinGecko data), so the release APK has the "Try a sample wallet" button. The workflow sets `APP_VERSION` to the tag, and `apps/mobile/app.config.ts` makes it the version of the app (the Settings footer, the `versionName` of the APK); a build without it (debug, local) takes the version of `apps/mobile/package.json`. Every release carries both assets: run the workflow twice with the same tag, `abi: arm64-v8a` and `abi: x86_64`, then publish the release (the workflow creates it as a draft). For an x86_64 emulator, run the `release-apk` workflow with
`abi: x86_64` (the asset is `angler-pocket-<tag>-x86_64.apk`; the default asset is `-arm64-v8a`), or set `ANDROID_ABI=x86_64`
for the local script. The size of each `release-apk` run is the check; read it from the uploaded APK.

Create a keystore once and keep it safe: an update can only be installed over an APK signed with the same key.

```bash
keytool -genkeypair -v -keystore angler-pocket.jks -alias angler -keyalg RSA -keysize 2048 -validity 10000
```

A Gradle `assembleRelease` run outside the script, without `ANGLER_KEYSTORE_FILE`, signs with the debug key. Do not
publish that APK.
