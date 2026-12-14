# One headline, two markets

Under a story, the stock screen shows how two tokenized versions of the same company moved over the same window since
the headline. `GET /stocks/{ticker}/comparison?since={ISO time of the headline}` answers it.

## What is compared

- The versions are the ones of `GET /stocks/{ticker}/versions` that the stock guard trusts (a pool above the liquidity
  floor, a price near the all-venue price). The two with the deepest top pool are compared. The company is the one of the
  story: the feed picked it from the entities that Angler tags as the subject, above a confidence limit.
- The candles are the hourly candles of the top pool of each mint, from CoinGecko, the same read as the chart. Each
  candle is already divided by the Token-2022 multiplier of its own time (see `scaled-ui-amount.md`); the comparison
  converts no unit again.
- Both versions use the same two instants. The start is the close of the first candle that closes at or after the
  headline. The end is the close of the latest candle that has closed and that both series have: a candle that is still
  open has no close.
- The card says how long the headline waited for the window: "Headline 12:05 UTC, first shared price 13:00 UTC (55 min
  later)". It is read from `since` and `startAt` of the answer, rounded to whole minutes and written as minutes up to
  an hour and as hours and minutes over it. The window line under it names both ends of the window, the start and the
  end (`endAt`), with their dates.
- `movePct` is `end / start - 1` in percent for each version. `gapPp` is the move of the first row minus the move of the
  second, in percentage points. It is a reading of two pools, not proof of an arbitrage, and the card says so.

## When it is closed

The answer is `{ status: "closed", reason }` and the app shows nothing, never a guess:

| Reason                    | When                                                                                                                                                                   |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fewer_than_two_versions` | Fewer than two versions pass the stock guard, or one of them has no pool.                                                                                              |
| `candle_missing`          | A candle from the start to the end is missing in either series, or the headline is older than the 7 days of candles, so the first close after it is not in the series. |
| `no_close_after_headline` | No candle has closed after the first one yet (a headline of the last hour or two).                                                                                     |

A failed read of the candles, or a multiplier that cannot be read, is an error (502), which the app also shows as nothing.
Two multiplier steps inside one window cannot be told from the mint account (it holds one step); the candles are then
off by the older step, as for the chart.

## Demo mode

The recording holds the candles of the version that the feed shows. The recorder (`record-after-hours`) also reads the
candles of the second version of each story's ticker, so a recording made after this change answers the comparison from
the recording. A recording made before it has one series per stock, and the comparison is closed with `candle_missing`.

With three or more reliable versions the two with the deepest top pool are compared; the others are left out. A failed read of the all-venue price skips the price-gap test of the guard for that read, so a comparison can show a pool that the guard did not vet against that price; the card is closed for a pool under the liquidity floor either way.
