# Device checklist

For a real Seeker or Android phone with the release APK `v0.1.0` or later. It lists only what an emulator cannot show.
Everything else (screens, charts, demo mode) is covered by the tests and the emulator. Tick one box for each line. Write
down the phone, the Android version, the APK tag and the date.

| Phone | Android | APK tag | Date | Tester |
| ----- | ------- | ------- | ---- | ------ |
|       |         |         |      |        |

**Before you start**

- Install the APK from the GitHub release (allow installs from the source you use). A phone with an x86 chip cannot run it.
- Turn off battery saver for Angler Pocket. Keep mobile data or Wi-Fi on.
- Wallets: the wallet of the Seeker for part 2. For the Sell lines, a wallet that holds a little of a tokenized stock.
- **Never confirm a swap in the wallet.** Every line that reaches the wallet prompt ends with Cancel. No real trade is made.
- If a line fails, write the line number, take a screenshot, and save `adb logcat -d | grep -i angler` if you can.

## 1. The backend of the APK

The release APK is built for the hosted API (`https://pocket-api.angler.network`). The app shows no address, so compare data.

| #   | Step                                                                                                                                     | What to see                                                                                                                   | Pass / Fail |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ----------- |
| 1.1 | On a computer: `curl -s https://pocket-api.angler.network/health`                                                                        | `"status":"ok"`, `"demo":false` and a `commit`                                                                                | ☐ / ☐       |
| 1.2 | Open the app, Markets tab                                                                                                                | Stories with the time of today or of the last days. The market line has no "Recorded data, as of ...". No "Demo data" label.  | ☐ / ☐       |
| 1.3 | On a computer: `curl -s https://pocket-api.angler.network/after-hours \| jq '.items[0] \| {title, publishedAt, price: .token.priceUsd}'` | The newest story of the app has this title (the feed is cached for up to 5 minutes). The price on its screen is near `price`. | ☐ / ☐       |
| 1.4 | Turn on airplane mode, pull the After Hours list down                                                                                    | An error with a retry button, not an empty list. Turn airplane mode off and tap retry: the stories come back.                 | ☐ / ☐       |

## 2. Seeker wallet (on a Seeker, with a primary `.skr` name and a Genesis Token)

| #   | Step                                                              | What to see                                                                                                                                                                                                             | Pass / Fail |
| --- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| 2.1 | First run: tap **Connect wallet** on the welcome screen           | The wallet of the Seeker opens with one sheet that connects and signs in ("Sign in to Angler Pocket"). Approve. The app comes back with the chip on the home screen: the `.skr` name or the short address, and a check. | ☐ / ☐       |
| 2.2 | Look at the top card of the Portfolio tab                         | The `.skr` name as the title, the short address under it, and a green **Seeker verified** chip.                                                                                                                         | ☐ / ☐       |
| 2.3 | Look at the list below it                                         | Your tokens with price and value, and a 24 h change. If the wallet holds SKR, it is in the list even when its value is small. "Powered by CoinGecko API" is on the screen.                                              | ☐ / ☐       |
| 2.4 | Tap the chip on the home screen                                   | Settings opens at the wallet card. The Sign-In card says **Signed in**. A wallet that does not take a sign-in with the connect shows a **Sign in** button here instead.                                                 | ☐ / ☐       |
| 2.5 | Settings tab, tap **Disconnect**                                  | The Portfolio tab asks to connect again. The `.skr` name is gone.                                                                                                                                                       | ☐ / ☐       |
| 2.6 | On another Android phone, a wallet with no `.skr` name (optional) | The card shows the short address and no chip. The portfolio still loads.                                                                                                                                                | ☐ / ☐       |

## 3. Notifications in the background

Set up once: Settings tab, turn on **After-hours alerts**, allow notifications when Android asks. No message appears under the
switch (a message says that the system blocks notifications or background work: fix it in the phone settings and retry).
Connect the wallet. On an After Hours story, tap **Follow** for one stock.

| #    | Step                                                                                                                                                                                                                                               | What to see                                                                                                                                                                                                                                                                       | Pass / Fail        |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| 3.1  | In Settings tap **Send test alert**, then press Home and pull the shade down                                                                                                                                                                       | A notification such as `NVDA -3.07% since Fri close` for a stock you follow, with the headline as text and `Test alert · US market closed · opens ...` (or `Market open`, when it is open) as sub-text, with a **Buy** button (and **Sell** if you hold the token of that story). | ☐ / ☐              |
| 3.2  | Swipe the app away from the recent apps (the notification stays), then tap **Buy** on the notification                                                                                                                                             | The app starts on the swap screen. The amount is filled in (10 USDC) and a quote loads with the price impact. **The wallet has not opened.**                                                                                                                                      | ☐ / ☐              |
| 3.3  | On that screen tap **Confirm in wallet**                                                                                                                                                                                                           | The wallet shows the swap. **Cancel** it. The app is back on the swap screen, with no error and no "sent" screen. The wallet has no new transaction.                                                                                                                              | ☐ / ☐              |
| 3.4  | Sell: with a wallet that holds the token of an alert, tap **Sell** on the notification                                                                                                                                                             | The swap screen opens with the whole balance as the amount and a quote. The wallet has not opened. Tap **Confirm in wallet**, then **Cancel**.                                                                                                                                    | ☐ / ☐              |
| 3.5  | An alert about a stock you do not hold                                                                                                                                                                                                             | The notification has **Buy** only, no **Sell**.                                                                                                                                                                                                                                   | ☐ / ☐              |
| 3.6  | After Hours alert, in the background: keep alerts on, swipe the app away, and wait (Android runs the check at most every 15 minutes, and later when the phone is idle) until news about your followed stock comes out while its exchange is closed | A notification such as `NVDA +0.40% since Fri close`, body the headline, sub-text `US market closed · opens ...`, without you opening the app. A tap opens that story. Write the wait time.                                                                                       | ☐ / ☐ / not seen   |
| 3.7  | Held token, in the background: the same, with news about a token the wallet holds                                                                                                                                                                  | A notification such as `SOL +3.20%`, body `since: <headline>`, with no buttons. A tap opens the token screen.                                                                                                                                                                     | ☐ / ☐ / not seen   |
| 3.8  | Earnings night, in the evening when a followed or held company reports after the close (look at an earnings calendar; the check runs within 15 minutes)                                                                                            | One ongoing notification "NVDA reported after the close" with the price of the tokenized stock, the move since the release and the latest headline. It does not make a sound.                                                                                                     | ☐ / ☐ / no release |
| 3.9  | Keep that notification for an hour                                                                                                                                                                                                                 | The same notification is updated (still one, no second one, no sound). It is gone after the exchange opens.                                                                                                                                                                       | ☐ / ☐ / no release |
| 3.10 | Tap **Buy** on a real alert (not the test)                                                                                                                                                                                                         | The same as 3.2 and 3.3: the swap screen, then the wallet prompt on **Confirm in wallet**, then **Cancel**.                                                                                                                                                                       | ☐ / ☐ / not seen   |

"Not seen" is not a failure: the line depends on real news. Write how long you waited.

## 4. Widgets

| #   | Step                                                                                         | What to see                                                                                                                                                                                  | Pass / Fail |
| --- | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| 4.1 | Long-press the home screen, Widgets, find **Angler Portfolio** and add it (wallet connected) | Portfolio value, 24 h change, the biggest mover, "Updated hh:mm" and "Powered by CoinGecko API". No "Demo data" label.                                                                       | ☐ / ☐       |
| 4.2 | Add **Angler After Hours**                                                                   | "Market closed · what the chain says" (or the open state) with up to three of the stocks you follow or hold and their move. With no followed stock: the text "Follow a stock in the app...". | ☐ / ☐       |
| 4.3 | Open the app, open the Portfolio tab, go back to the home screen                             | Within a minute the "Updated" time of the Portfolio widget is the current time.                                                                                                              | ☐ / ☐       |
| 4.4 | Leave the phone alone for 30 to 60 minutes (screen off, not charging)                        | The "Updated" time moves on its own. Android may wait longer when the battery is low: write what you saw.                                                                                    | ☐ / ☐       |
| 4.5 | Follow one more stock in the app, go to the home screen                                      | The After Hours widget shows it (after the app or the 30 minute refresh).                                                                                                                    | ☐ / ☐       |
| 4.6 | Tap a row of the After Hours widget                                                          | The app opens on the story of that stock.                                                                                                                                                    | ☐ / ☐       |
| 4.7 | Disconnect the wallet in Settings, go to the home screen                                     | The Portfolio widget asks for a wallet. The After Hours widget still shows the followed stocks.                                                                                              | ☐ / ☐       |
| 4.8 | Restart the phone, look at the home screen                                                   | Both widgets are still there and draw their last data (not a blank box).                                                                                                                     | ☐ / ☐       |

## Result

Lines that failed, with the line number and what you saw:

-
