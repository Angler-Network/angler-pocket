# Market state

The After Hours feed must know if a stock exchange is open. The API answers this from the file
`apps/api/data/market-sessions.json`. A script generates the file. No person writes it.

## Source

The Python package `exchange_calendars`, pinned to 4.13.4, holds the exchange data. It covers weekends, holidays and
early closes (for example 24 December, which closes at 18:00 UTC). The script
`apps/api/scripts/tools/generate-market-sessions.py` reads the package and writes the open and close time (UTC) of each
session of XNYS. XNAS has the same sessions, so it is not in the file until something needs it.

The window is rolling and depends only on the day of the run. It starts 400 days before that day, so news of the last
days still finds its last close, and it ends 365 days after it. Two runs on the same day write the same sessions.

Regenerate the file from `apps/api`:

```sh
uv run --with exchange_calendars==4.13.4 python scripts/tools/generate-market-sessions.py
```

The backend reads only the JSON file, so it needs no Python at run time. `loadMarketState()` reads the file and
validates it with a zod schema when the server starts, so a bad file stops the start.

## Use

`marketState(exchange, at)` in `src/market/state.ts` returns:

- `open`: true when `at` is inside a session. A session is open from its open time up to, not including, its close time.
- `lastClose`: the close of the latest session that ended at or before `at`.
- `lastOpen`: the open of the latest session that started at or before `at`: today's bell while the exchange is open.
- `nextOpen`: the open of the first session after `at`.
- `nextClose`: the close of the current session while the exchange is open, else of the next one.

A time outside the generated sessions throws `MarketCalendarRangeError`. A wrong answer would look like a normal one.

## Ticker to exchange

Every tokenized stock in the CoinGecko categories is a US listing. So a ticker that maps to a Solana token (#30) is on
XNYS, and `TOKENIZED_STOCK_EXCHANGE` in `src/market/exchange.ts` names it. The form of the ticker does not decide the
exchange: Angler writes a US share class with a dot (`BF.B`), and `.L` (London) has the same shape. A ticker with no
token, such as `LLOY.L`, is dropped and counted, because it does not map. The map matches share classes with `.`, `-`
or no separator (see the ticker map).

## Expiry

A test fails when the sessions end within 30 days of the current date. The file covers one year, so the test fails
around 8 November 2027. Run the script again then.
