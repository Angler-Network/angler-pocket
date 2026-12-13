# Demo script (3 minutes)

The click path to show the app on the live product. Use the release APK from the latest release (arm64 on a Seeker or an
Android phone) with the hosted backend `https://pocket-api.angler.network`. The numbers on screen change every day: read
them from the screen, not from this page.

The story in one sentence: Wall Street closes at 4. Solana does not. News breaks at night or at the weekend, after the
regular US session ends, and the tokenized stock on Solana keeps trading. The app shows its price, the move since the close and the news, and you trade from
the notification.

## Before you start

- The US exchange must be **closed**: before 14:30 UTC or after 21:00 UTC on a weekday, or at the weekend. The move since
  the close is then the headline. Check it:
  `curl -s https://pocket-api.angler.network/after-hours | jq '.items[0].market.isOpen'` must print `false`.
- Phone: the release APK, a wallet with about 20 USDC for the buy and a little SOL for the network fee, notifications
  allowed for Angler Pocket.
- Pick the stock from the news of the day, not from habit. The best stock has a story that came out **since the close**
  and a real move. List them:
  `curl -s https://pocket-api.angler.network/after-hours | jq -r '.items[] | select(.publishedAt >= .market.lastCloseAt) | "\(.ticker) \(.moveSinceLastClosePct) \(.title)"'`.
  Follow that stock. The test alert then names that story (a story since the close comes before an older one). If no
  story came out since the close, use the biggest mover of the board and say that the alert is a test.
- Use a stock whose quote agrees with the price on screen. Open its Buy screen first: the gap line under the quote must be
  under 0.5%. If it is not, use another stock. Prefer a stock whose close line ("$X on Solana at the Fri close") is near
  the exchange close: the pool price at 21:00 UTC can differ from the exchange close by a percent or more.
- Warm the backend up after a deploy, a minute before you record. The first call after a start reads every upstream and
  can take seconds:
  `for p in after-hours/board after-hours stocks/NVDA stocks/NVDA/next-open tokens/So11111111111111111111111111111111111111112/news; do curl -s -o /dev/null -w "%{http_code} %{time_total}s $p\n" https://pocket-api.angler.network/$p; done`.
  Run it twice: the second run must answer 200 in well under a second. Do not deploy the API on the day.
- In the app, before you start: Connect wallet and sign in (one wallet sheet). Follow NVDA and allow alerts when the sheet
  asks. Add both widgets (Portfolio and After Hours) to the home screen.
- Screen recording on, Do Not Disturb off, a clean home screen.

## Click path

| Time         | Screen and action                                                              | What is on screen                                                                                                                                                                                      | Say                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| 0:00 to 0:15 | A locked phone. Open Settings, tap **Send test alert**, press Home, lock, wake | The notification "NVDA -x.x% since Fri close", the headline, "Test alert · Wall Street closed · opens Mon 9:30 AM ET" (a phone outside New York time adds its own time in brackets) and the Buy button | "It is the weekend. Nasdaq is closed. Nvidia just moved. Wall Street closes at 4. Solana does not."                                    |
| 0:15 to 0:45 | Tap **Buy** on the notification                                                | The trade screen "Buy NVIDIA": the price, the balance, the amount with the quote already asked, "You get about ..." and "1 NVDAx = $... · x% above the pool price"                                     | "The button opens the prepared trade. It stops one tap before the wallet: nothing is signed from a notification."                      |
| 0:45 to 1:05 | Tap **Confirm in wallet**, approve in the wallet                               | The wallet sheet with the transaction, then "Trade submitted", "10 USDC for about ..." and the transaction link                                                                                        | "The backend asks Jupiter for the route and simulates the exact transaction. The wallet signs it through Mobile Wallet Adapter."       |
| 1:05 to 1:35 | Go back to **Markets**                                                         | "Wall Street is closed", the next open with a countdown, the movers with price and move since the close, the News and Following segments, "Data by CoinGecko"                                          | "Every tokenized stock with real liquidity, its price on Solana and the move since the close. Prices and candles come from CoinGecko." |
| 1:35 to 2:10 | Tap **NVDA**                                                                   | The price, the move, "$... on Solana at the Fri close", the chart from the close to now with the dashed close line, the story card, the all-venue row, Sell and Buy                                    | "The story that moved it comes first. The multiplier of the Token-2022 mint is read from the chain and divided out candle by candle."  |
| 2:10 to 2:30 | Tap **i**                                                                      | "What is NVDAx" and "How this price is made": the pool price, the multiplier, the liquidity                                                                                                            | "No hidden maths: the pool price divided by the multiplier."                                                                           |
| 2:30 to 2:50 | **Portfolio** tab                                                              | Total value, "Your stocks, after hours" when the wallet holds tokenized stocks, "Crypto", and the news about the tokens                                                                                | "And your own holdings, with the news about them."                                                                                     |
| 2:50 to 3:00 | Home screen with both widgets, then the app icon                               | The After Hours widget with price and move per stock, the Portfolio widget with value and 24h change                                                                                                   | "Angler Pocket: After Hours for tokenized stocks on Solana. Built on the CoinGecko API, for Solana Seeker."                            |

## If something differs on the day

- The market is open: the header says "Wall Street is open" and the list shows what happened last night and today. Run the
  script when the exchange is closed.
- The wallet holds too little USDC: the button reads "Needs 10.00 USDC" and nothing is offered. That is by design. Fund the
  wallet.
- The quote is more than 0.5% from the price on screen: use another stock.
- The widget shows an older time: Android refreshes it at most every 30 minutes. Open the app once first.
- On an emulator with the Fake Wallet the Confirm step stops at the quote, because the Fake Wallet holds no funds. Use a
  funded wallet for the signed trade.
