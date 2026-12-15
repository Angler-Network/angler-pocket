# Since your alert

When an After Hours alert is made (by the background poll or by the test alert), the app saves a snapshot on the phone: the story id, the ticker, the mint, the token multiplier, the price of one token, the `asOf` of the feed it read, the time of the phone, and the ids of the stories about the stock that the feed had then. Up to 30 snapshots are kept; the oldest go first.

The story screen and the quote screen of that story show a card "Since your alert" when a snapshot exists. Without a snapshot there is no card, and no earlier price is made up.

## What the card computes

- Price: `100 x (price now / price in the snapshot - 1)`, in percent. "Now" is the price of the same mint in the feed read now. The card shows both prices with the instant each was read.
- The change is left out when the snapshot has no price, when the feed now has no price for that mint, when the multiplier of the token differs, or when the feed was not read after the snapshot.
- New stories: the stories about the stock that are in the feed now, were not in the snapshot, and were published at or before the feed read. At most three are listed, newest first; the rest are counted. A story published before the feed that the alert read, but not in it then, is labelled "Published before the alert, added later".
- Nothing new: the card says so and names the feed read it checked. That is a real empty answer.

The code is in `apps/mobile/src/features/alerts/util/notification/alert-snapshot.ts`; the numbers are tested in `alert-snapshot.test.ts`. The card sits in `features/alerts/ui/alerts-ui-since-card.tsx`. No order, arm or swap logic is touched.
