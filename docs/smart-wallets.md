# Smart wallets

The Wallets tab of Markets lists Solana wallets that were top net buyers of a token shortly before news about it came
out. It shows what the price did in the hour after. It is a track record of timing. It is not a signal, and the app never
says that anyone knew anything.

Wording in the app and in these docs: "bought before the news", "price followed". Nothing implies that a wallet knew anything.

## What the tab shows

The list comes from `GET /smart-wallets` (the backend reads it from the Movers service; the app never calls Movers). The
app keeps the order of the backend, which ranks by rate and then by number of notes. Each row has:

- the short address, like the wallet chip (`78cqwR…SaK4`),
- "Bought before the news N times",
- "Price followed K of N", and the rate in percent only from `SMART_WALLET_MIN_NOTES_FOR_RATE` notes (3). Under that the
  counts stand alone: a rate of two notes would say nothing,
- the age of the last note,
- a star to follow the wallet.

Wallets that the backend marks `likelyMarketMaker` are hidden. The switch "Show likely market makers or bots" shows them
with the mark "Likely market maker or bot". Under the title the tab says: "Small samples, a one-hour window. The price
following the buy is a correlation, not knowledge of anything."

A tap on a row opens the wallet screen (`/smart-wallet/<address>`): the counts and the notes, newest first. A note has the
symbol, the date in UTC, what the wallet bought net before the news in USD, and the price move in the hour after. A tap on a
note opens the token screen. Prices on the tab and the screen are CoinGecko data and carry its attribution.

Loading, empty and error states are the frames of the other tabs. The list is never replaced by a made-up number.

## Follow

A follow is saved on the phone, per signed-in address (`angler-pocket.smart-wallets-followed.<address>`), as a list of
`{ wallet, followedAt }` checked with a schema; data that is not valid reads as none. At most `SMART_WALLETS_FOLLOW_MAX`
(10) wallets can be followed, the most that the activity route takes in one request.

Without a sign-in a tap on the star opens the sheet "Sign in to follow wallets" with the Connect wallet button. The sign-in
is the one of Settings (Sign-In With Solana, one wallet sheet). When it succeeds, the follow completes. Nothing is sent or
paid.

After a follow, a sheet like the one of the first stock Follow asks to turn alerts on, or says "Alerts are on" with "Send a
sample alert" and Done. The sample is a local notification built from the latest note of the wallet and labeled "Test
alert". A tap opens the token screen. It writes nothing to the state that the poll uses, so it never hides a real alert.

## Alerts

The background task of [alerts](alerts.md) has one more step. When alerts are on, the notification permission is granted
and the wallet of the poll has signed in, it reads the followed wallets and calls
`GET /smart-wallets/activity?wallets=A,B&since=<time>`. For each new buy it shows a local notification:

- `<short wallet> bought $1.23K of NVDAx`,
- `<short wallet> bought NVDAx` when the amount has no price,
- the short mint in place of a symbol that CoinGecko does not know.

When the buy carries news, a second notification links the two: `News about NVDAx came 14 min after <short wallet>
bought`, then the headline. A tap on either opens the token screen.

State is saved in `angler-pocket.smart-wallets-activity`: for each wallet the instant that it was read up to, and the keys
of the buys and the news that were already notified. Rules:

- The request asks from the earliest wallet; each buy is checked against its own wallet. A poll asks back 90 minutes from the
  last read, because news can come out up to an hour after a buy. The keys stop repeats, and a buy that the user knows can
  still bring a news notification later.
- A buy from before the follow or before alerts were turned on never alerts.
- A wallet in `unavailable` keeps its last read: no buy for it does not mean no trade.
- More than 3 new items in one poll become the newest 3 and one summary notification.
- A failed request changes nothing; the next poll covers the gap.

Notifications use the "News alerts" channel of the other alerts. In demo mode the backend answers an empty list of buys, so
the sample alert is the way to see one. Nothing here signs or sends a transaction, and the swap code is not touched.

Settings shows "Following 2 wallets" under the alerts line when wallets are followed.

## Where it lives

`apps/mobile/src/features/smart-wallets` (data access, UI, util), the two calls in
`apps/mobile/src/features/api/data-access/api-client.ts`, the texts of the notifications in
`apps/mobile/src/features/smart-wallets/util/smart-wallet-notification.ts`, and the numbers in `smartWallets` of `apps/mobile/src/config.ts`. The
schemas are in `packages/shared/src/smart-wallets.ts`.
