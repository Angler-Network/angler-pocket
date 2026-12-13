# Honest limits

What the app does not do, and what an emulator or demo mode cannot show.

## No exchange close price

There is no exchange close price. No source with terms that allow showing it was found, so the moves start from the price of the token on Solana at the close.

## Pool numbers, not all-venue numbers

- The price and the 24h change of a holding are of its deepest pool on Solana, not the average over every venue that the CoinGecko coin page shows. For a tokenized stock the two differ by a fraction of a percent (on 13 December 2026: SPYx +0.63% in the pool, +0.29% over all venues). SOL is the exception: it is priced over all its markets, because the deepest pools of wrapped SOL are against worthless tokens.
- News of a token goes back `NEWS_MAX_AGE_DAYS` (30 by default), and every item shows its age. A token with little news can show one item that is weeks old. The coin tags of an item come from Angler; an item tagged with a coin that it only names in passing can show up under that coin.

## Demo mode

Without an Angler key the backend serves the recording of Saturday 12 December 2026, taken while Wall Street was closed (news, prices, charts, a sample wallet, an earnings release), so trying it needs no key. Prices do not move, every article and candle keeps the time it was recorded at (the same on every screen), and each market state is marked "Recorded data, as of ...". Because nothing is newer than the recording, the background alerts of demo mode find nothing new; "Send test alert" in Settings shows one. Every wallet address gets the recorded sample wallet, so the portfolio of a connected wallet (the empty Fake Wallet too) shows the sample holdings; the empty-wallet state needs live mode. The swap is recorded too: a quote at the recorded price and no transaction, so nothing can be signed. The price impact is "Not measured in demo mode" (there is no pool to measure it against), so the refusal of a high-impact quote needs live mode.

## What an emulator cannot show

The steps to check these on a real phone are in [docs/device-checklist.md](docs/device-checklist.md).

- The `.skr` name and the Seeker badge: they need a Seeker wallet. The Fake Wallet has neither.
- "Verification failed" on the Fake Wallet sheet. The identity file at `/.well-known/assetlinks.json` names the package and the SHA-256 fingerprint of the release certificate. Google's Digital Asset Links API confirms the statement, and the fingerprint matches the certificate of the release APK. On the emulator of 12 December 2026, with the release APK of v0.2.0, the right clock and the network on, the Fake Wallet still logs `ClientTrustUseCase: App-scoped authorization failed`, with no exception. The app icon and the name show, and connect and sign work. A wallet on a phone checks the same file.
- A swap prompt of the wallet: the backend simulates the transaction and refuses one that would fail on chain, so a swap needs a funded wallet (USDC for a buy, the stock for a sell). The Fake Wallet holds no funds: on an emulator Buy and Sell stop at the quote, with the neutral line "Balance 0.00 USDC. Add USDC to buy." and a grey button that reads "Needs 10.00 USDC". A swap that is signed and confirmed needs a real wallet on mainnet with USDC or the stock.
- Alerts on time: Android decides when the background task runs, and an emulator delays it more. "Send test alert" in Settings shows one at once.
- Widget refresh timing: both widgets draw on an emulator (checked on the release APK, acceptance passes 2 and 3), but Android decides when they refresh in the background (every 30 minutes at best); check it on a phone.
- The default release APK holds the arm64-v8a build only; an x86_64 emulator takes the `-x86_64` release asset or the debug build (see [Setup](../README.md#setup)).
