# Honest limits

What the app does not do, and what an emulator or demo mode cannot show.

## No exchange close price

There is no exchange close price. No source with terms that allow showing it was found, so the moves start from the price of the token on Solana at the close.

## Pool numbers, not all-venue numbers

- The price and the 24h change of a holding are of its deepest pool on Solana, not the average over every venue that the CoinGecko coin page shows. For a tokenized stock the two differ by a fraction of a percent (on 13 December 2026: SPYx +0.63% in the pool, +0.29% over all venues). SOL is the exception: it is priced over all its markets, because the deepest pools of wrapped SOL are against worthless tokens.
- News of a token goes back `NEWS_MAX_AGE_DAYS` (30 by default), and every item shows its age. A token with little news can show one item that is weeks old. The coin tags of an item come from Angler; an item tagged with a coin that it only names in passing can show up under that coin.

## Shared links: "Earliest we found"

- The search covers the English news of the last 48 hours (`FIRST_PUBLICATION_WINDOW_HOURS`), from Angler. A link to a story older than that, or in another language, finds nothing: the card says "No matching story" and what was searched. Related coverage in other languages can be listed once a story is found.
- "Earliest" means the earliest publication that Angler holds, not the earliest on the web. A source that gave a date and no time (midnight UTC) is left out of the order.
- The backend reads the link as text and never opens it. A link that is in no story of a stock on the board has no card.
- After a deploy the backend first builds the index of the window. Until it is built the answer is `unavailable` and the app shows no card; sharing the link again a little later works ([docs/features/share-target.md](../features/share-target.md)).
- The move since the first publication needs a pool with a candle before that time. It is hidden when there is none.
- Demo mode has no news archive: the app shows no card and treats the shared text as text.

## Two markets and the next open

- "Same news, two markets" needs two reliable tokenized versions of the stock and hourly candles for both, from the headline to now. It shows nothing for a headline of the last hour or two, for one older than 7 days, and for a stock with one version. The gap between the two is a reading of two pools, not proof of an arbitrage.
- The venue list of a stock needs a CoinGecko Basic plan or above; with a Demo key the stock screen leaves it out.
- The next open estimate is an experiment. It is no better than "the gap is the move so far" and is not advice ([README](../../README.md#next-open-estimate-experimental)).

## Demo mode

Without an Angler key the backend serves the recording of Saturday 12 December 2026, taken while Wall Street was closed (news, prices, charts, a sample wallet, an earnings release), so trying it needs no key. Prices do not move, every article and candle keeps the time it was recorded at (the same on every screen), and each market state is marked "Recorded data, as of ...". Because nothing is newer than the recording, the background alerts of demo mode find nothing new; "Send test alert" in Settings shows one. Every wallet address gets the recorded sample wallet, so the portfolio of a connected wallet (the empty Fake Wallet too) shows the sample holdings; the empty-wallet state needs live mode. The swap is recorded too: a quote at the recorded price and no transaction, so nothing can be signed. The price impact is "Not measured in demo mode" (there is no pool to measure it against), so the refusal of a high-impact quote needs live mode.

## What an emulator cannot show

The steps to check these on a real phone are in [docs/operate/device-checklist.md](../operate/device-checklist.md).

- The `.skr` name and the Seeker badge: they need a Seeker wallet. The Fake Wallet has neither.
- The wallet sheet says "Verification successful" for the release APK since the fix of the fingerprint in the identity file (a typo in two bytes made every wallet say "Verification failed" until then). A debug build or a build signed with another key still says "Verification failed"; the app works the same.
- A swap prompt of the wallet: the backend simulates the transaction and refuses one that would fail on chain, so a swap needs a funded wallet (USDC for a buy, the stock for a sell). The Fake Wallet holds no funds: on an emulator Buy and Sell stop at the quote, with the neutral line "Balance 0.00 USDC. Add USDC to buy." and a grey button that reads "Needs 10.00 USDC". A swap that is signed and confirmed needs a real wallet on mainnet with USDC or the stock.
- Alerts on time: Android decides when the background task runs, and an emulator delays it more. "Send test alert" in Settings shows one at once.
- Widget refresh timing: both widgets draw on an emulator (checked on the release APK, acceptance passes 2 and 3), but Android decides when they refresh in the background (every 30 minutes at best); check it on a phone.
- The default release APK holds the arm64-v8a build only; an x86_64 emulator takes the `-x86_64` release asset or the debug build (see [Setup](../../README.md#setup)).
