# Demo script (2 minutes 40)

The click path to film Angler Pocket v0.3.1 on an Android emulator, with the exact steps to trigger every shot. Total length
2:30 to 2:45. The numbers on screen change every day: read them from the screen, not from this page.

The story in one sentence: the regular US session ends at 4 PM ET. Solana does not close. News breaks at night or at the
weekend, and the tokenized stock on Solana keeps trading. The app shows its price, the move since the pool price at the
market close and the news, and you open the trade from the alert.

Rules for the take:

- **No signed trade unless a real one exists.** An emulator with the Fake Wallet holds no funds, so the trade stops at the
  quote ("Needs 10.00 USDC"). Do not edit a "Trade submitted" screen into the video. A signed trade is in the script only as
  Variant B, with a funded wallet, and only when a real trade is meant to be shown.
- The alert on screen is the one of **Settings, Send test alert**: its sub-text says "Test alert". Say so; do not call it
  a live alert.
- Do not dwell on the "open +x%" notes of the widget and do not open the next open card: it is an experiment, below the
  story, and not part of this film.
- Say "after the regular US session ends", never "the only live price".

## Prepare the emulator (once, 10 minutes before)

Use a fresh emulator: Pixel 8 profile (1080 x 2400), Android 16 (API 36), x86_64 image with Google APIs, wiped. The release
APK and the Fake Wallet come from [the quickstart in the README](../../README.md#quickstart-2-minutes). Do not use the emulator
that holds a funded wallet for this part, and never press Disconnect on that one: the Fake Wallet makes a new key on
every connect.

```bash
export PATH=$PATH:~/Android/Sdk/platform-tools
adb install -r angler-pocket-v0.3.1-x86_64.apk            # the file of the latest release
adb install fakewallet-v1-debug.apk
adb shell cmd uimode night yes                            # dark mode: the widget is dark too
adb shell locksettings set-disabled false                 # so that Sleep and Wake show a lock screen
```

1. The exchange must be **closed**: before 14:30 UTC or after 21:00 UTC on a weekday, or at the weekend. Check it:
   `curl -s https://pocket-api.angler.network/after-hours | jq '.items[0].market.isOpen'` prints `false`.
2. Pick the stock from the news of the day. The best one has a story that came out **since the close** and a real move:
   `curl -s https://pocket-api.angler.network/after-hours | jq -r '.items[] | select(.publishedAt >= .market.lastCloseAt) | "\(.ticker) \(.moveSinceLastClosePct) \(.title)"'`.
   Below, this stock is called `STOCK`. If no story came out since the close, use the biggest mover and say that the alert is a test.
3. Warm the backend a minute before you record, twice; the second run answers in well under a second. Do not deploy the API
   on the day.
   `for p in after-hours/board after-hours stocks/NVDA tokens/So11111111111111111111111111111111111111112/news; do curl -s -o /dev/null -w "%{http_code} %{time_total}s $p\n" https://pocket-api.angler.network/$p; done`
4. Open the app. The welcome screen shows first. **Look around first** is not needed: tap **Connect wallet** now, and **Sign
   in** in the wallet sheet, so that the app has a wallet. (You will show this sheet again in the film: see 0:50.)
5. Follow `STOCK` **first**. Open it from Markets, News tab, and tap **Follow** (top right). The sheet "Get an alert when
   STOCK news breaks after hours?" opens: tap **Allow**, tap **Allow** on the Android permission, tap **Send a sample alert** (the sheet closes itself, and the alert is in the notifications) or tap **Done**. The test alert
   names the story of the first stock you follow that has one, so follow only `STOCK` for the alert, then follow two more for
   the widget: in Markets, Movers, **press and hold** a row for one second (an empty star turns full; `adb shell input swipe 540 1190 540 1190 1200`).
6. Set the rule of `STOCK` for the threshold shot: stock screen, scroll to **Your alert**, tap **2%** and **$1.00M**.
7. Add the **Angler After Hours** widget: `adb shell input keyevent KEYCODE_HOME`, long-press the empty home screen
   (`adb shell input swipe 540 1000 540 1000 1200`), **Widgets**, type "Angler" in the search box, open **Angler Pocket**, and
   drag the After Hours card onto the home screen (`adb shell input draganddrop 540 1152 540 1000 1500` with the card in the
   same place as in the picker). The widget shows the three followed stocks and "Data by CoinGecko". Leave the home screen clean.
8. Screen recording on: `adb shell screenrecord --size 1080x2400 --bit-rate 8000000 --time-limit 180 /sdcard/demo.mp4`
   (180 s is the limit of one file: record the second half as a second file). Do Not Disturb off.

## Click path

| Time         | Shot and how to trigger it                                                                                                                                                                                                                                 | What is on screen                                                                                                                                                                                                                                                         | Say                                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0:00 to 0:10 | **Lock-screen alert.** Settings tab, tap **Send test alert** (the first time Android asks for notifications: Allow). Then `adb shell input keyevent KEYCODE_SLEEP`, wait 1 s, `adb shell input keyevent KEYCODE_WAKEUP`. Start filming on the lock screen. | The lock screen with the notification "STOCK +x.x% since Fri close", the headline, "Test alert · Wall Street closed · opens Mon 9:30 AM ET", and **Buy**. Pull it open to show the line "Published … UTC · seen … UTC · Price data by CoinGecko".                         | "It is the weekend. The regular US session is over, and Solana does not close. A story about a stock I follow just broke. This is a test alert."                                     |
| 0:10 to 0:35 | **Buy from the alert.** Tap **Buy** on the notification (on the lock screen without a PIN it opens at once).                                                                                                                                               | "Buy STOCK": "STOCKx · $… · Wall Street closed", "Price data by CoinGecko, hh:mm UTC", 10 USDC already set, the quote "You get, about …", "At least …", "Slippage allowed 0.50%", "Quoted hh:mm UTC", the button.                                                         | "Buy opens the prepared trade with the quote already asked. The price is CoinGecko's, with its time, and the least I receive is on the card. Nothing is signed from a notification." |
| 0:35 to 1:05 | **The wallet sheet** (Variant A, no funds). Back twice, Settings tab, **Disconnect**, then **Connect wallet**. Hold on the sheet for 3 s.                                                                                                                  | The Fake Wallet sheet "Sign in with Solana": the icon and name Angler Pocket, `pocket-api.angler.network`, **Status: Verification successful**, the message. Tap **Sign in**. The app returns with the chip (short address and a check), and Settings says **Signed in**. | "One wallet sheet connects and signs me in. The wallet checked the app: verification successful. No key leaves the wallet."                                                          |
| 1:05 to 1:25 | **Markets.** Tap the Markets tab; pull the movers into view.                                                                                                                                                                                               | "Wall Street is closed", the Closed pill and the countdown to the open, "Solana price since Fri close", the movers with price and move, "Data by CoinGecko" under the list.                                                                                               | "Every tokenized stock with a real pool, its price on Solana and its move since the pool price at the market close. Prices come from CoinGecko."                                     |
| 1:25 to 1:50 | **A stock and its story.** Tap `STOCK` (News tab, or the row). Hold on the top, then scroll to **What happened**.                                                                                                                                          | The price, "since Fri close", "$… · Solana pool price at the Fri market close", the chart from the close with the dashed close line, then the story with "Published …UTC" and "Read the original article at …".                                                           | "The move is measured from the Solana pool price at the close, not the official closing price. The story comes with its time in UTC and a link to the original article."             |
| 1:50 to 2:10 | **My own threshold.** Scroll to **Your alert**. Tap **2%**, then **$1.00M**. Optional insert (see below): the alert that this rule holds back, and the one it lets through.                                                                                | The card "Your alert": "Alert when it moves at least, since the close" and "Only when its pool holds at least", with the chips; "Saved on this phone."                                                                                                                    | "I choose how far a stock must move, and how big its pool must be. The background check holds an alert back until both are met, and the alert says why it came."                     |
| 2:10 to 2:25 | **Widget.** `adb shell input keyevent KEYCODE_HOME`. Hold on the After Hours widget for 4 s.                                                                                                                                                               | "Wall St closed · opens Mon 9:30 AM ET", three followed stocks with price and move, "Data by CoinGecko", the time of the data.                                                                                                                                            | "And the home screen shows what the chain says while the market is closed."                                                                                                          |
| 2:25 to 2:40 | **Share to Pocket.** `adb shell am start -a android.intent.action.SEND -t text/plain -p network.angler.pocket --es android.intent.extra.TEXT "'STOCK beats estimates'"` (use the real ticker; quote it twice).                                             | The app opens on the stock screen of the ticker in the text.                                                                                                                                                                                                              | "Share a line from any app, and Angler Pocket opens the stock."                                                                                                                      |
| 2:40 to 2:45 | Home screen, then the app icon.                                                                                                                                                                                                                            | The icon and the widget.                                                                                                                                                                                                                                                  | "Angler Pocket: after hours for tokenized stocks on Solana. Built on the CoinGecko API, for Solana Seeker."                                                                          |

### Optional insert: the rule holds an alert back, then lets it through (about 20 s)

This is a real run of the background check, not an edit. It needs a story that came out after the moment you turn alerts on,
so the emulator clock is set back first. Use the story of `STOCK` from step 2 above; `T` is a time of day before its
`publishedAt`. The result of a run of this on the emulator is in [docs/operate/device-checklist.md](../operate/device-checklist.md).

```bash
adb root; adb shell settings put global auto_time 0
adb shell date -u 121200002026.00            # MMDDhhmmYYYY.ss, before the story was published
# in the app: turn alerts on (Follow STOCK, Allow), set Your alert to 2%
adb shell date -u "$(date -u +%m%d%H%M%Y.%S)"                                  # back to the real time
adb shell input keyevent KEYCODE_HOME                                         # the check does not run in the foreground
id=$(adb shell dumpsys jobscheduler | grep -E "^\s+JOB .*network.angler.pocket" | head -1 | sed -E 's/.*\/([0-9]+):.*/\1/')
adb shell cmd jobscheduler run -f -n androidx.work.systemjobscheduler -u 0 network.angler.pocket $id
```

With a rule above the move of the story, nothing arrives. Set **1%** (and **Any size**), put the app in the background, run the
last command again: the alert arrives and ends "Moved -x.xx%, your threshold 1%". Film the two runs one after the other.

### Variant B: a funded wallet (only when a real trade is meant to be shown)

With a wallet that holds USDC, **Confirm in wallet** (0:35) opens the swap prompt of the wallet. Show the prompt, then
either **Cancel** (the app returns to the quote with no error) or, if a real trade is meant to be shown, approve a real trade and show
"Trade submitted" with the transaction link. Never film the SIWS sheet on this emulator after a Disconnect: do the
connect and sign-in shot (0:35 to 1:05) on a second, fresh emulator and cut it in.

## If something differs on the day

- The market is open: the header says "Wall Street is open". Film when the exchange is closed.
- The wallet holds too little USDC: the button reads "Needs 10.00 USDC" and nothing is offered. That is by design, and it
  is what the film shows. Do not fund a wallet only for the film.
- The test alert names another stock: you followed another stock first. Unfollow it, or reinstall and follow `STOCK` first.
- The quote is more than 0.5% from the price on screen: use another stock.
- The widget shows an older time: Android refreshes it at most every 30 minutes. Open the app once first.
- The wallet sheet says "Verification failed": the identity file does not match the APK. Stop and check
  [docs/features/identity.md](../features/identity.md); the release workflow checks it, so a published release should never say so.

## Optional inserts new in v0.2.7 (each about 15 s)

Each insert is a real record: read the numbers from the screen, and say the time that the screen shows.

- **Earliest we found.** The link of a news story that another source printed first. At the time of writing the pair is a CNBC link and a Bloomberg story about the Microsoft outage: `adb shell am start -a android.intent.action.SEND -t text/plain -p network.angler.pocket --es android.intent.extra.TEXT "https://www.cnbc.com/2026/12/14/india-indigo-flights-cancelled-microsoft-outage.html"`. The card shows the oldest publication with its UTC time, the link you shared, the move with its UTC window next to the percent ("from <time> to <time> UTC") and "Searched the last 48 h of news (en)". The scan covers the last 48 hours, so look for a fresh pair on the day: `curl -s "https://pocket-api.angler.network/news/first-publication?url=<link>"` must answer `"status":"matched"`.
- **Same news, two markets.** `adb shell am start -a android.intent.action.VIEW -d anglerpocket://stock/NVDA`, scroll under the story to **Same news, two markets**. It shows two tokenized versions over one window, the difference in percentage points and "A gap between two pools is not proof of an arbitrage". It needs a stock with two versions that pass the pool checks; `curl -s "https://pocket-api.angler.network/stocks/NVDA/comparison?since=<story time>"` must answer `"status":"open"`.
- **Since your alert.** After a test alert, open the story from the notification (or Buy on it: the card is above the quote). The price then and now each carry their read time, so wait for a feed read at least five minutes newer than the alert and pull to refresh; before that the card says "No price to compare yet" and that is the true state.
