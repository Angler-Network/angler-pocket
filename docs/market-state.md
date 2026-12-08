# Market state

The After Hours feed must know if a stock exchange is open. The API answers this from the file
`apps/api/data/market-sessions.json`. A script generates the file. No person writes it.

## Source

The Python package `exchange_calendars` holds the exchange data. It covers weekends, holidays and early closes
(for example 24 December, which closes at 18:00 UTC). The script `apps/api/scripts/generate-market-sessions.py` reads
the package and writes the open and close time (UTC) of each session for XNYS and XNAS. The window starts 30 days before
the run, so news of the last days still finds its last close. It ends at the last session that the package knows.

Regenerate the file from `apps/api`:

```sh
uv run --with exchange_calendars python scripts/generate-market-sessions.py
```

The backend reads only the JSON file, so it needs no Python at run time. The file is validated with a zod schema when
it loads.

## Use

`marketState(exchange, at)` in `src/market/state.ts` returns:

- `open`: true when `at` is inside a session. A session is open from its open time up to, not including, its close time.
- `lastClose`: the close of the latest session that ended at or before `at`.
- `nextOpen`: the open of the first session after `at`.

A time outside the generated sessions throws `MarketCalendarRangeError`. A wrong answer would look like a normal one.

## Ticker to exchange

`exchangeForTicker(ticker)` in `src/market/exchange.ts` decides the exchange from the ticker form that Angler uses:

- No suffix is a US listing. It maps to XNYS. XNYS and XNAS have the same sessions.
- A suffix after a dot (`AC.TO`, `LLOY.L`) is a Yahoo exchange code. The scope is US listings only, so the result is `null` and the feed drops the item and counts it.
- A US share class has a hyphen (`BRK-B`), so it is a US listing.

## Expiry

A test fails when the sessions end within 30 days of the current date. The file covers one year, so the test fails
around 8 November 2027. Run the script again then.
