# Share to Pocket

Angler Pocket takes plain text that another app shares. A user who reads "NVDA beats estimates" in a chat or a news app
taps Share, picks Angler Pocket, and lands on the stock.

## What opens

`resolveSharedText` (`apps/mobile/src/features/share/util/resolve-shared-text.ts`) reads the text in this order. The
first way that finds something decides.

| Order | What it looks for                                                                     | Result                                 |
| ----- | ------------------------------------------------------------------------------------- | -------------------------------------- |
| 1     | A Solana address (base58, 32 to 44 characters, a valid key)                           | The token screen, no search            |
| 2     | A `$TICKER`, such as `$NVDA` or `$BRK.B`                                              | The stock of that ticker               |
| 3     | A ticker in capitals, such as `NVDA`                                                  | The stock of that ticker               |
| 4     | A word that is the first word of a company name, such as `Nvidia`, in any letter case | The stock of that company              |
| 5     | Nothing                                                                               | Markets, with the search box filled in |

A ticker counts only when the stock search (`GET /stocks/search`) has a stock with exactly that ticker, so "CEO" is not a
stock. A company counts only when its name starts with the word. One stock opens its screen. Two or more open a short list
("Which stock?") with the same rows as the search. A text costs at most `shareTarget.maxLookups` searches, and only its
first `shareTarget.maxTextLength` characters are read (`apps/mobile/src/config.ts`).

## A shared news link

A text that holds an http(s) link (`firstLinkIn`, `apps/mobile/src/features/share/util/shared-link.ts`) and no Solana
address (a link to a token on an explorer still opens the token) opens a result card before the ways above, which then
apply only when the card has nothing to show. The card shows the oldest publication that Angler found for the story of the link, the link that
was shared, and the move of the stock token since that first publication.
The action ("Open MSFT") is pinned under the page, above the system navigation bar, so that three-button navigation does not cover it.

`GET /news/first-publication?url=` (`apps/api/src/first-publication`) answers it:

1. The backend keeps an index of the English news of the last 48 hours, duplicates included (`GET /v1/news` with
   `include_duplicates=true`, about 13,000 items on 14 December 2026). The first read takes about 10 seconds and starts at
   deploy (`warm-up.ts`); until it is done the answer is `unavailable`. Then it is read again every minute from 30 minutes
   before the end of the last read. Settings: `FIRST_PUBLICATION_*` in `apps/api/.env.example`.
2. The link is normalized (`normalizeUrl`) and looked up by that key. Scheme and its case, `www.`, a default port, the
   fragment, a trailing slash, `utm_*` and other tracking parameters do not matter; the path keeps its case. Both the
   shared link and every link of the index go through the same function. The link is parsed, never opened: the backend
   does not fetch a URL that a user sends.
3. The story is the item and the rows of `GET /v1/news/{id}/related` (which leaves the item itself out, so it is added).
   The publications are sorted by `published_at`, the first is the earliest. The first row of a story carries the entity
   tags; the repeats usually carry none, so the stock is the equity (`entities[].canonical_id` is its ticker, not the
   `canonical_id` of the item) with the highest confidence of any row that is on the board. A row whose time is exactly
   midnight UTC is a source that gave a date and no time: it is left out of the order, so it is never the earliest.
4. The move is `100 x (P_latest / P_first - 1)` from one pool of the token of the stock: `P_first` is the close of the last
   minute with a trade before the first publication, `P_latest` the close of the latest completed minute (CoinGecko pool
   OHLCV, one minute candles). Each close is divided once by the Token-2022 multiplier in force in its own minute
   (`adjustCandles`), so a split between them is not a move.

   The answer carries both ends of the window as `move.atFirstAt` and `move.nowAt`: the end of each minute, in UTC. The
   card writes the window next to the percent (`formatUtcWindow`), for example "-0.11% from 03:00 to 03:17 UTC"; a window
   that crosses midnight in UTC names the month and the day on both ends ("from 12-13 21:59 to 12-14 03:17 UTC").

The card ends with the number of publications, what was searched ("Searched the last 48 h of news (en) ...") and the line
"English link search · related coverage may include other languages" (`shareTarget.languageCaption`,
`apps/mobile/src/config.ts`): the index reads English news only, but the related items of a story can be in other
languages, and a link in another language is not searched.

What is left out: a link that is in no story of a stock on the board answers `none` and the card says "No matching story"
with what was searched. The percent is hidden when the token has no pool, the pool has no candle before the first
publication or none completed, a price is not positive, or the multiplier of the mint cannot be read. Demo mode has no
news archive: the answer is `unavailable`, the card is left out and the text is resolved as below. The same happens when
the backend is down.

On a real story of 14 December 2026, sharing `https://www.cnbc.com/2026/12/14/india-indigo-flights-cancelled-microsoft-outage.html`
shows the Bloomberg item (`2026-12-14 00:44 UTC`) as the earliest and MSFT as the stock.

## How it is wired

- `expo-share-intent` (a config plugin and a small native module, in `app.json`) adds the `ACTION_SEND` filter for
  `text/plain` to the main activity and hands the text to JavaScript. The iOS part is off.
- `ShareIntentProvider` wraps the app in `src/app/_layout.tsx`. `useOpenSharedText` pushes `/share?text=...` when the text
  arrives, the navigator is ready and the welcome screen is gone. A share that comes while the welcome screen is up
  waits and lands after it.
- `/share` (`ShareFeatureEntry`) shows the card of a link (`ShareFeatureLink`), else resolves the text and replaces itself with the stock or token screen, so back leads to
  where the user was. For no match it goes back to Markets with the text in the search box.
- A cold start and a warm start both work: the module keeps the intent until the app reads it.

## Check it on a device

The change is native (a manifest entry and a module), so it needs a build, not a bundle swap. Run these on an emulator or a
phone with the release build. Quote the text twice: once for your shell, once for the shell on the device.

```bash
adb shell am start -a android.intent.action.SEND -t text/plain -p network.angler.pocket \
  --es android.intent.extra.TEXT "'NVDA beats estimates'"                      # the NVDA screen
adb shell am start -a android.intent.action.SEND -t text/plain -p network.angler.pocket \
  --es android.intent.extra.TEXT "'So11111111111111111111111111111111111111112'"   # the token screen
adb shell am start -a android.intent.action.SEND -t text/plain -p network.angler.pocket \
  --es android.intent.extra.TEXT "'NVDA and AMD both up'"                      # the list: NVDA, AMD
adb shell am start -a android.intent.action.SEND -t text/plain -p network.angler.pocket \
  --es android.intent.extra.TEXT "'good morning everyone'"                     # Markets, search with the text
```

For a cold start, run `adb shell am force-stop network.angler.pocket` first. On a fresh install the welcome screen shows
first: tap **Look around first**, and the share lands.
