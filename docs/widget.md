# Home-screen widgets

Two Android widgets, drawn with `react-native-android-widget` (0.26.1, checked on 8 December 2026 with `npm view`; it needs
Expo 54 or later). Both are declared in `apps/mobile/app.json` (the config plugin writes the widget providers and the
Android classes at prebuild). Each update draws every widget twice, with the light and the dark Angler colors from
`global.css` as hex (`widgetPalettes` in `widget-theme.ts`); Android shows the drawing that matches the night mode of the
system and swaps it when the mode changes, without a new update.

| Widget       | Size                       | Shows                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------ | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Portfolio`  | 4x2                        | The portfolio value, its 24 h change and the three largest holdings with their value and 24 h move. With no wallet it says "Connect a wallet or follow a stock"; a tap opens the app                                                                                                                                                                                                               |
| `AfterHours` | 4x2, resizable down to 4x1 | The market state ("Wall St closed · opens Mon 9:30 AM ET"), then up to three stocks with their price and their move since the last close. The stocks you follow or hold come first; free rows are filled with the first rows of Movers, in its order (deep pools first). The footer says what the rows are: "Following", "Top movers", or "Following + top movers". A tap on a row opens the stock |

Both widgets spread their rows over the whole box. The number of rows follows the height the launcher gives the widget
(`visibleRows`): a tall 4x2 shows three, a short one two, a 4x1 one. Rows that do not fit are left out, never cut. The
widgets say nothing about the multiplier of a token; the stock screen does, in its info sheet.

The widget picker shows a preview image of each widget (`apps/mobile/assets/widget-preview`, declared as `previewImage` in
`app.json`). The images are crops of the real widgets, drawn by an emulator from the recorded demo data. To make them again:

1. Start the API in demo mode (`DEMO_MODE=true`, see `apps/api/.env.example`).
2. Print the storage entries: `tsx apps/mobile/scripts/widget-demo-snapshot.ts <api url> <sample wallet> 3 NVDA,ORCL,MU`. The
   script builds the snapshot with the code the app uses and refuses an API that is not in demo mode.
3. Install a release APK on an emulator, start the app once, stop it, and write the two entries into its storage
   (`adb root`, then `sqlite3` on `databases/RKStorage`, table `catalystLocalStorage`). Switch on airplane mode, so the widget
   refresh cannot replace the snapshot with live data.
4. Add both widgets from the launcher, take a screenshot of each, and crop the widget with its rounded corners.

Make the images again after every re-recording of the demo fixtures. The market line of the After Hours preview must read
"Market closed", as the product does; the recordings are made while the exchange is closed (`record-after-hours`).

Every widget carries "Powered by CoinGecko API". The footer gives the time of the data on the clock of the phone with its
zone ("Updated 9:14 PM GMT+3"), not a relative time: the widget is drawn at most every 30 minutes, so "5m ago" would soon be
wrong. Recorded data (demo mode) is marked in the footer ("Recorded Dec 9, 7:42 AM GMT"), because the market state of a
recording is the state of the recording.

## Data

The widgets draw one saved snapshot (`angler-pocket.widget-snapshot` in AsyncStorage, `widgetSnapshotSchema`):

1. The app saves it whenever it has new data (`useWidgetSync`, in the tab layout): the portfolio of the active wallet, the
   After Hours feed, the followed tickers and the health of the API. It then asks both widgets to draw it
   (`requestWidgetUpdate`).
2. On their own interval (30 minutes, the minimum Android allows) and when they are added, the widgets run the task handler
   (`registerWidgetTaskHandler` in `index.js`) with no screen. It asks the API again for the wallet that the app saved
   (`refreshWidgetSnapshot`) and saves the result. What fails to load stays as it was saved, so a phone without a network
   keeps showing its last data.
3. Followed stocks need no wallet: with none, the After Hours widget shows them and the Portfolio widget asks for a wallet. When
   the user disconnects, the app saves a snapshot without the wallet, so the widgets drop its portfolio. The snapshot also
   keeps the followed list, so a storage error does not empty the After Hours widget.
4. Android wakes both widgets together; they share one refresh. The market line of the After Hours widget is worked out when
   it is drawn (a market past its next open reads "opened", not "closed"); recorded data stands at its recording. The
   Portfolio widget says "Updated" from the time of the portfolio data.

The widgets read the API only through the typed client; no key is in the app. In demo mode the API serves the recorded
fixtures, so the widgets show recorded data too.

## What is checked

- `composeSnapshot`, `toPortfolioView`, `toAfterHoursRows` and `refreshWidgetSnapshot` have tests (which stock rows show, which
  part is kept when a request fails, what is forgotten when the wallet changes).
- `expo prebuild` writes the two widget providers and the two Android classes. Both widgets draw on an Android 16 emulator
  with the release APK (acceptance passes 2 and 3, 8 December); refresh timing in the background is checked on a phone.

## Next open estimate on the After Hours widget

While the exchange is closed, a row shows the estimate of the next open after the ticker, for example `NVDA open +1.8%`, in a
small muted font so the price and the move keep their columns. The widget asks `GET /stocks/{ticker}/next-open` for each row
when it refreshes and saves the gap in the snapshot (`nextOpenGapPct`). A row with no estimate, a read that fails and an open
exchange show the row as before. See [gap-model.md](gap-model.md) for what the estimate is.
