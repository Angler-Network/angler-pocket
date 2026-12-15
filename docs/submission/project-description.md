# Project description

Text for the places that ask for a short description of Angler Pocket. The facts match the README.

**Name.** Angler Pocket: After Hours for tokenized stocks

**One line.** Wall Street closes at 4. Solana does not. Angler Pocket shows what tokenized stocks do while the exchange is
shut, with the news that moved them, on your lock screen and home screen, and you trade from the notification.

**What it does.** News about a listed company breaks at night, at the weekend or on a holiday. The exchange is closed, so
your broker shows Friday's close. The tokenized stock of that company trades on Solana all the time. Angler Pocket shows
its price, the move since the last close, the move since the story and its liquidity. You follow stocks, get an alert when
news about one breaks, and buy or sell from the notification. The money step always stops one tap before the wallet: the
wallet signs, never the app. A home-screen widget shows what the chain says for the stocks you follow. Share a news link into the app and it shows the earliest publication of that story that Angler holds, with the move of the stock token since then. Under a story, two tokenized versions of the same stock are compared over the same window. A Wallets tab lists wallets that bought a token before news about it and how often the price followed in the next hour; you can follow a wallet and get an alert when it buys. It shows a correlation, not knowledge of anything. The wallet side
stays: connect once and see what your tokens are worth, what moved them and the news about them.

**How the CoinGecko API is used.** It is the core of the app.

- The tokenized stock categories and the coin platforms give the Solana mint of each stock. The map from a ticker to its
  tokens is built from this data at run time. There is no list of ours.
- Onchain token data gives the price, the 24h change and the liquidity of a token and of each wallet holding. Pool OHLCV
  candles give the move since the close, the move since a story and every chart.
- The RWA endpoints give the all-venue price of a stock and where it trades. A stock whose pool price is far from the
  all-venue price is left out, so a wrong price is never shown.
- Every screen that shows CoinGecko data says "Data by CoinGecko" or "Powered by CoinGecko API". The app holds no key: the
  backend calls CoinGecko.

**How Solana Mobile is used.**

- Mobile Wallet Adapter connects the wallet and Sign-In with Solana signs you in, in one wallet sheet. A buy or a sell of a
  tokenized stock is signed and sent in the wallet. The app checks that the fee payer is your wallet first.
- The swap comes from Jupiter, and the backend simulates the exact transaction before the wallet sees it.
- The prices of the Token-2022 stocks are divided by the multiplier read from the chain, so a split is never a fake move.
- On a Seeker: the `.skr` name, the Seeker Genesis Token badge and the SKR balance.
- Android native: two home-screen widgets, notifications with Buy and Sell buttons, and Share to Pocket for text and news links.

**Try it.** Install the APK from the latest GitHub release and open it. It needs no key. To connect a wallet on an
emulator, install the Fake Wallet. The README has the steps, and demo mode runs the whole app from recorded data with no
key.
