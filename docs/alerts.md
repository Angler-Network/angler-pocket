# News alerts

The phone shows a notification when news about a token in the wallet arrives. It has the symbol, the price move since
publication, and the news title: `SOL +3.20%`, then `since: <title>`. A tap opens the token screen.

## Flow

1. In Settings the user turns alerts on. The app asks for the notification permission (Android 13 and later) and
   registers a periodic background task with `expo-background-task`. The app saves the wallet and the time of this
   moment as the last check.
2. About every 15 minutes Android runs the task, also when the app is closed. The task calls
   `GET /alerts?wallet=<address>&since=<last check>` and shows one local notification per item with
   `expo-notifications`. Then it moves the last check to the time the request started. A failed request leaves the
   last check as it was, so the next poll covers the gap.
3. A tap carries the mint in the notification data. The app validates it and opens `/token/<mint>`.

The "Send test alert" button in Settings reads the newest alert from the same endpoint (with `since` at the start of
time) and shows it through the same function as the background task.

## Backend matching

`matchAlerts` in `apps/api/src/alerts/match.ts` is a pure function. An item becomes an alert when:

- it was published after `since`,
- its price reaction names a token the wallet holds. The reaction names the token by mint, so two tokens with the same
  symbol do not mix.

An item without a price reaction is left out: it has no known token and no move to show. Each news id appears once,
newest first. Stablecoins never get news: the news service skips them (`newsForMints`), and the demo manifest marks
them.

The held tokens come from the portfolio service in live mode. Demo mode has no demo portfolio yet, so a demo wallet
holds all tokens of the recording (`apps/api/fixtures/manifest.json`). The alerts then work offline, from the fixtures.

## Limits

- Android decides when the task runs. The interval is a minimum, not a promise, and some phone makers delay it more.
- Alerts need a notification permission and a saved wallet. With no wallet the switch stays off.

## What remote push would need

Local notifications need no server state, so a judge's APK works as is. Remote push (news while the phone sleeps, within
seconds) would need:

- A Firebase project with Cloud Messaging, `google-services.json` in the app, and the Expo push service or the FCM
  HTTP v1 API with a service account key on the backend.
- The app sends its push token and the wallet to the backend. The backend stores them (a database, not the memory
  cache) and removes tokens that the push service reports as invalid.
- A worker on the backend that watches Angler for new news (a poll or a webhook), runs the same `matchAlerts` for each
  stored wallet, and sends the push. The notification text stays the same.
- The user must be able to turn it off, and the backend must delete the wallet link when they do.
