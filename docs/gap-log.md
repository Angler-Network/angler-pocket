# The log of the next open estimates

The stock screen shows a track record next to the estimate of the next open: how many opens were graded, how often the
direction was right and how far off the estimate was. The numbers come from a log that nothing edits. See
[gap-model.md](gap-model.md) for the model and the definition of the open.

## The log

The log is the orphan branch `gap-log`. It holds JSON lines files and no code:

- `estimates/<date of the open>.jsonl`: one line per estimate, with the inputs (price now, price at the last close, the move,
  the hours to the open), the estimate with its range and `n`, the model version and the time it was made.
- `grades/<date of the open>.jsonl`: one line per stock and open, with the price on Solana at the bell.

The date is the UTC date of the bell. A grade is computed from the estimate and the bell price when the API reads the log
(`apps/api/src/gap/log.ts`); the log holds raw facts only.

For each stock and open, the estimate that counts is the last one logged before the bell. An estimate logged at or after the
bell is ignored. The first grade of an open counts.

## The workflow

`.github/workflows/gap-log.yml` runs about every 30 minutes and calls the public API (the repository variable
`LIVE_API_URL`). GitHub starts scheduled runs late or skips them on a busy day: on 10 to 12 December an hourly schedule
of this repository ran 7 times in 3 days. So each real run starts the next one about 30 minutes after it ends, unless
another run is already waiting. The schedule (minute 7 and 37 of every hour) stays as a second way in. If the chain
stops (for example after a run is cancelled), one manual run with `dry_run` off starts it again. It runs `apps/api/scripts/gap-log/gap-log.ts`, which does two things:

1. Grades. For an estimate whose bell passed 30 minutes ago and that has no grade, it reads `lastOpen` of
   `GET /stocks/{ticker}/next-open` (the open of the 15 minute candle at the bell) and appends the grade.
2. Estimates. While the exchange is closed, for each stock of the board with a deep pool, it reads
   `GET /stocks/{ticker}/next-open` and appends the estimate when one is due: the first one, then one about every 3 hours,
   and one more in the last hour. What is due comes from the file itself, so a late or skipped run only delays a line.

Safety:

- It uses the `GITHUB_TOKEN` of the run with `contents: write` and no other secret.
- One run at a time (`concurrency: gap-log`, no cancel).
- It only appends. There is no force push. Before the push the workflow fails if any line was removed.
- An estimate is not logged when the bell has passed, or for another open than the next one.
- The first run creates the branch.

To test it, run the workflow by hand: `dry_run` is on by default, prints the lines that it would append and changes nothing.
With `dry_run` off a manual run appends like a scheduled one. The script runs on its own too:

```
API_URL=<api url> GAP_LOG_DIR=<a checkout of gap-log> DRY_RUN=true pnpm --filter @angler-pocket/api gap-log
```

## The API

`GET /stocks/{ticker}/next-open` answers with the estimate (or the reason there is none), its inputs, the price at the latest
bell and the track record of the stock and of all stocks. The API reads the raw files of the branch from `GAP_LOG_URL`
(by default `https://raw.githubusercontent.com/Angler-Network/angler-pocket/gap-log`, the public branch of this repository), the dates of the last `GAP_LOG_LOOKBACK_DAYS` days, and keeps the
result for `GAP_LOG_TTL_SECONDS`. If the branch cannot be read the track record is empty for that time; the estimate does not
depend on it. Demo mode has no track record.
