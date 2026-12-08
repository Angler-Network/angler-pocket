# Home-screen widgets

Two Android widgets, drawn with `react-native-android-widget` (0.26.1, checked on 8 December 2026 with `npm view`; it needs
Expo 54 or later). Both are declared in `apps/mobile/app.json` (the config plugin writes the widget providers and the
Android classes at prebuild), and both show the dark Angler colors from `global.css` as hex (`widget-theme.ts`).

| Widget       | Size | Shows                                                                                                                                                                                                            |
| ------------ | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Portfolio`  | 4x2  | Portfolio value, 24 h change, the holding that moved the most, and the time of the data                                                                                                                          |
| `AfterHours` | 4x3  | "Market closed: what the chain says" for the stocks you follow or hold (up to 3), move since the last close, and the multiplier ("x8 adj.") next to the ticker of a scaled stock; a tap on a row opens the story |

The rows sit at the top of the widget, one under the other. The widget picker shows a preview image of each widget
(`apps/mobile/assets/widget-preview`, drawn with the widget colors and the Sora font from sample values). An empty wallet shows
"$0.00", as the Portfolio tab does; a dash means the holdings have no price.

Every widget carries "Powered by CoinGecko API". Recorded data (demo mode) is marked "Demo data", and the After Hours widget
says "Recorded, as of ..." because the market state of a recording is the state of the recording.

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
- `expo prebuild` writes the two widget providers and the two Android classes. The widgets were not drawn on a device or an
  emulator.
