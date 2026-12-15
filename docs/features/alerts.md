# News alerts

The phone shows a notification when news about a token in the wallet arrives. It has the symbol, the price move since
publication, and the news title: `SOL +3.20% since the news`, then the headline. A tap opens the token screen.

## Flow

1. The user turns alerts on in Settings, or with Allow on the sheet that the first Follow opens ("Get an alert when NVDA
   news breaks after hours?", asked once). Settings shows "Following 2 stocks · last checked 21:05": the start of the
   last background check. The app asks for the notification permission (Android 13 and later), checks
   that the phone allows background work, and registers a periodic task with `expo-background-task`. The app saves the
   active wallet, the time of this moment, and an empty list of alerted news ids.
2. About every 15 minutes Android runs the task, also when the app is closed. The task calls
   `GET /alerts?wallet=<address>&since=<time>`. `since` is 30 minutes before the last check, but never before the
   moment the user turned alerts on. The overlap finds news that reached the backend late, and it makes a slow or fast
   phone clock harmless.
3. The task skips ids that already alerted (the app remembers the last 100). It shows the newest 3 new items as local
   notifications with `expo-notifications`, and one summary notification for the rest. Then it saves the ids and moves
   the last check to the time the request started. A failed request changes nothing, so the next poll covers the gap.
4. A tap carries the mint in the notification data. The app validates it and opens `/token/<mint>`, also after a cold
   start (it waits until the navigator is ready).

The wallet follows the active wallet from any screen. When the user disconnects the wallet, the alerts stay on and the
poll goes on for the followed stocks; it drops the wallet and stops asking about its tokens. The wallet kit loads the saved
account asynchronously, so a missing wallet at app start drops nothing; only a wallet that goes away while the app runs is
dropped.

## Notification channel

News alerts (token alerts, After Hours alerts and their summary) use the Android channel "News alerts" with high
importance, so an alert pops up as a banner over the screen and not only as an icon in the status bar. Android keeps the
importance a channel was made with: an app update cannot raise it. So the channel has a new id (`alerts.channelId` in
`apps/mobile/src/config.ts`), and at start-up the app deletes the channel of the old id (`alerts.retiredChannelId`) that
an older install made with default importance.

While the app is open, the notification handler shows an alert as a banner too, with the sound of its channel
(`apps/mobile/src/features/alerts/util/foreground-behavior.ts`). Android drops a notification down as a banner only when
it may make a sound: a silent handler kept every alert, the test alert too, out of sight while the app was open.

## Held tokenized stocks

For a held coin, `GET /alerts` matches the news that Angler tags with the coin. Angler tags a company as an equity, not as a
coin, so for a held tokenized stock (a mint of the ticker map) the backend takes the stories of its ticker from the After
Hours feed instead, with the move since publication. Those are the stories that the feed shows: each names the company in its
headline or first sentence. The route answers the same in demo mode, from the recorded feed. On the phone nothing changes:
the poll already shows a story once when the token alert and the After Hours alert carry the same id, as the After Hours alert.

## After Hours alerts

The same task also watches the stocks of the After Hours tab (#35). In each poll it reads `GET /after-hours`, the followed
tickers (local storage) and the mints of the wallet (the portfolio of the wallet). A story becomes an alert when:

- it came out while its exchange was closed (`closedAtPublish`),
- it was published after the `since` of the poll (the same overlap rule),
- its ticker is followed, or its token is held (the held mints come from the saved snapshot of the widgets, refreshed by the
  app and by the widget refresh, so the poll makes no portfolio request),
- its id has not alerted yet (one list of ids for both kinds of alert).

**Your alert for a stock.** The stock screen has a card "Your alert" with two sets of chips: how far the token must move since the last close (any move, 1%, 2%, 3%, 5%) and how much the top pool must hold (any size, $100K, $1.00M, $5.00M). The choices are in `alertRules` in `apps/mobile/src/config.ts`; the rule is saved on the phone (`angler-pocket.alert-rules`), by ticker. A stock with no rule alerts as before. With a rule, an After Hours story alerts only when its move since the close, up or down, reaches the threshold and the pool reading reaches the floor; a condition that cannot be read (no move, no liquidity reading) is not met. A story held back is not remembered, so it alerts in a later poll when its move crosses the threshold; for a stock with a rule the poll looks at stories since the user turned alerts on, not only since the last check. The third line of the body says why it fired: `Moved +3.10%, your threshold 2%`, and with a floor `pool $2.35M, your floor $1.00M`. If the rules cannot be read from storage the poll fails and covers the gap at the next one, like the followed list. The rules do not apply to alerts about held tokens (news about a token you hold) or to the earnings night.

The notification is `NVDA -3.07% since Fri close` (the move since the last close, as on the card; else `since the article`; else `NVDA news`),
the body is the headline and a line with two times in UTC and the attribution, `Published 2026-12-13 14:05 UTC · seen 18:05 UTC · Price data by CoinGecko`, and the sub-text is the state of the market at that moment: `Wall Street closed · opens Mon 9:30 AM ET (5:30 PM GMT+3)`, or `Market open`
(a feed that says closed, read after its next open, counts as open). `Published` is the time of the article. `seen` is the time of the background check that found it and read the price; the notification is local, so it is shown in the same moment, and there is no separate delivery time or push server. Days and times are on the clock of the exchange, as in the
Markets header: the Friday close reads `Fri` on a phone where it is already Saturday. The local time in brackets shows only
when the phone's clock reads differently. A tap opens the story (`/after-hours/<id>`). The two kinds of alert share the cap of 3 per poll
and the one summary; a story that is both a token alert and an After Hours alert shows once, as the After Hours alert.
If the feed or the followed list cannot be read, the poll shows what it has, remembers the ids and does not move the last
check, so the next poll covers the gap. If only the held mints are missing, the followed stocks still alert and the check
moves on.

Followed stocks need no wallet. Alerts can be turned on without one: the poll then asks about the followed stocks alone and
skips the news about tokens. When the user disconnects the wallet, the alerts stay on and drop the wallet.

`matchAfterHoursAlerts` in `apps/mobile/src/features/alerts/util/notification/after-hours-alert.ts` is a pure function with tests. The "Send test alert"
button shows the alert the user would get, in the same format, with the state of the market of this moment. `pickTestStory`
chooses the story: the newest story of the first followed stock that has one, else of a stock the wallet holds, else the
story with the biggest move. It works in demo mode (the recorded news is older than the moment alerts were turned on, so it
would never alert by itself). `Test alert` is the start of the sub-text (`Test alert · Wall Street closed · opens ...`); the
title is the one of a real alert. Its id is remembered like any alert, so the poll does not show the same story again. When the
feed has no story, the button shows the newest alert of `GET /alerts` for the wallet (with `since` at the start of time),
or says that there is no news yet.

## Buy and Sell on the alert

An After Hours alert has a **Buy** button, and a **Sell** button too when the wallet holds the token (an `expo-notifications`
category each: `after-hours-buy`, and `after-hours-trade` for Buy and Sell; both are registered once, when the task module
loads). A followed stock that the wallet does not hold has Buy only. The test alert follows the same rule. The alerts about the
news of a held token have no buttons: the swap route trades tokenized stocks only.

Mobile Wallet Adapter needs an activity in the foreground to show the signature, so a button opens the app
(`opensAppToForeground`); a swap cannot be signed from the background. The wallet never opens by itself: the button brings the
user **one tap from the signature**, with the amount and the quote on screen. The response of the tap carries
the button and the story id, and `routeForNotification` (`apps/mobile/src/features/alerts/util/notification/notification-route.ts`) turns it into a screen,
also after a cold start (the same wait for the navigator as for a plain tap):

| Tap                         | Screen                            |
| --------------------------- | --------------------------------- |
| The alert                   | The story, `/after-hours/<id>`    |
| Buy                         | `/swap/<id>?side=buy&prepared=1`  |
| Sell                        | `/swap/<id>?side=sell&prepared=1` |
| An alert about a held token | The token, `/token/<mint>`        |

`prepared=1` makes the swap screen set the amount; the quote then comes as for a typed amount (`useSwapFlow`). A Buy spends
`swap.quickBuyAmount` USDC (10, in `apps/mobile/src/config.ts`); a Sell sells the whole position (the balance of the wallet,
rounded down). The amount is taken once, when the balance is known, so a later refresh of the balance does not change the amount
of a quote that is on screen. The user reads the quote and the price-impact warning, and signs with **Confirm in wallet**;
the wallet then shows the swap and the user approves or cancels there. The app signs nothing itself. If the quote fails, or there
is nothing to sell, the screen stays as the normal swap screen, with the amount filled in. With no wallet connected the connect
card comes first. In demo mode the balance of the wallet is not known, so a Sell opens with no amount.

When the story of the link is not in the cached feed (the alert is newer than the cache), the screen reads the feed again once
before it calls the link invalid.

## Earnings night

For the stocks the user follows or holds, a company that reports earnings while its exchange is closed gets one ongoing
notification: "NVDA reported while Wall Street is closed" (after the close, before the open or at the weekend), with the price of the tokenized stock on Solana (and "(x8 adj.)" after it when the
price was divided by a Token-2022 multiplier that is not 1, `formatScalingCompact`), the move since the release,
and under it the title of the latest news of the ticker (from the After Hours feed). The data is `GET /earnings-events` of the
backend (SEC EDGAR 8-K item 2.02 filings, see `docs/architecture.md`). The app asks for the followed tickers, the tickers of the
held tokens that the feed knows, and the tickers of the nights that are running for a token that is still held, so that a night
does not end when its news leaves the feed. The most tickers in one request is `EARNINGS_TICKERS_MAX` in `packages/shared`;
the backend and the app both use it.

- **Updated in place.** The notification has a fixed identifier per ticker (`earnings-<TICKER>`), so each poll replaces it
  and no second one appears. It has its own channel, "Earnings night", with low importance: no sound and no pop-up, so an
  update does not ring again. It is ongoing (sticky) until the event ends.
- **A swipe is respected.** From Android 14 the user can swipe an ongoing notification away. `expo-notifications` has no
  listener for that, so the poll reads it from the shade: a night that the app showed and that is gone from the shade was
  swiped away, and it is not shown again before the event ends. The app remembers each night it showed (`earnings-store.ts`:
  release, end, mint, swiped) in its own storage. A new release of the same ticker is a new night and shows again.
- **The end comes from the clock.** Each night has an end time (`endsAt`, the next open). On every poll and whenever the app
  comes to the foreground, the nights past that time are removed with no request, so a missing network or a late backend does
  not keep one on the screen. The backend also stops listing the event at the open, and then the poll removes it. The end is
  also when the user no longer follows or holds the stock, and when alerts are turned off.
- **Failures keep it.** When the request fails, the feed cannot be read, or the backend lists the ticker as `unavailable`
  (the SEC could not be read), every notification stays as it is, until its end time. An outage must not clear an earnings
  night that is going on. One notification that fails to show does not stop the others or the removals.
- **One notification per story.** A company with a night under way gets no separate After Hours alert: its news is in the
  ongoing notification, and the story is remembered as alerted. The earnings step runs first in the poll, and the two steps
  of the poll are settled on their own: one that fails does not stop the other.
- **When it runs.** In the same background poll as the other alerts (every 15 minutes at most), when the user turns alerts on,
  and after the test alert, so the notification does not wait for the next poll.
- **Demo mode.** The backend replays the recorded release (the companies in `apps/api/fixtures/earnings.json`) at the
  recording time, so following one of them shows the notification. The recorded `endsAt` lies in the past, so the app takes
  the time that the night had left at the recording (`asOf` against `endsAt`) and counts it from now: a backend clock that
  differs from the phone by more than `alerts.earningsRecordedAfterMs` is a recording. The night then ends by the phone
  clock like a live one.
- **Limits.** A held stock whose news has never been in the feed gets no notification, because the feed is where the app
  learns the ticker of a mint. The notification has no Buy and Sell buttons; those belong to the news alert.

## Backend matching

`matchAlerts` in `apps/api/src/alerts/match.ts` is a pure function. An item becomes an alert when:

- it was published after `since`,
- its Angler importance score is at least `ALERTS_MIN_IMPORTANCE` (0 to 100, default 35),
- its price reaction names a token the wallet holds. The reaction names the token by mint.

An item without a price reaction is left out: it has no known token and no move to show. Each news id appears once,
newest first.

The news service picks the token of an item by symbol, because Angler tags news with symbols. A worthless token named
`SOL` next to real SOL would take the real news. So of held tokens that share a symbol, only the most valuable one is
looked at (`dropSymbolCollisions`). Stablecoins (in live mode the Solana mints of the coins in the CoinGecko categories of `STABLECOIN_CATEGORIES`, read
once for all requests, kept for `STABLECOIN_TTL_SECONDS`, and served stale while it is read again or when that read fails; in demo mode the flag of the recording) and unknown mints never get news and use no slot of the feed
(`NEWS_MAX_MINTS` counts only tokens that can have news).

The route shares the news service and the portfolio service (and their caches) with `/news` and `/portfolio`.

The held tokens come from the portfolio service, most valuable first. Demo mode serves the recorded sample portfolio
for every wallet (`apps/api/fixtures/portfolio`), so the alerts work offline, from the fixtures.

## Limits

- Android decides when the task runs. The interval is a minimum, not a promise, and some phone makers delay it more.
- News older than the overlap window that the backend did not yet have at the last check is missed.
- Alerts need a notification permission. Without a wallet only the followed stocks alert.

## What remote push would need

Local notifications need no server state, so the released APK works as is. Remote push (news while the phone sleeps, within
seconds) would need:

- A Firebase project with Cloud Messaging, `google-services.json` in the app, and the Expo push service or the FCM
  HTTP v1 API with a service account key on the backend.
- The app sends its push token and the wallet to the backend. The backend stores them (a database, not the memory
  cache) and removes tokens that the push service reports as invalid.
- A worker on the backend that watches Angler for new news (a poll or a webhook), runs the same `matchAlerts` for each
  stored wallet, and sends the push. The notification text stays the same.
- The user must be able to turn it off, and the backend must delete the wallet link when they do.

## Followed wallets

The same task also watches the wallets that the user follows in the Wallets tab: a notification for each new buy, and one for
news that came out after it. See [smart-wallets.md](smart-wallets.md).
