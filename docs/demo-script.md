# Demo script (3 minutes)

The exact click path for the demo video, on the live product: release APK `v0.1.0-rc9` (arm64 on a Seeker or an Android
phone) against the hosted backend `https://pocket-api.angler.network` (live mode). The numbers below were read from the
live API on 9 December 2026 at 02:33 UTC; on the day of recording they are different, so read them from the screen.

## Before you record

- Record while the US exchange is **closed**: before 14:30 UTC or after 21:00 UTC on a weekday, or at the weekend. Then
  every card says "Market closed" and the move on Solana since the close is the headline. Check it:
  `curl -s https://pocket-api.angler.network/after-hours | jq '.items[0].market.isOpen'` must print `false`.
- Phone: the release APK from the [latest release](https://github.com/Angler-Network/angler-pocket/releases/latest),
  Seeker's wallet (or Phantom) with a little USDC for the buy and a little SOL for the network fee, notifications allowed
  for Angler Pocket.
- In the app, before recording: Portfolio → **Connect Wallet** with that wallet; Settings → turn on **News alerts**; on
  After Hours, **Follow** NVDA (so the widget and the alerts have a stock); add both widgets (Portfolio and After Hours)
  to the home screen. The story button then reads **Following** instead of Follow.
- Earnings row (optional): the app can follow a company only from one of its After Hours stories, so the earnings
  notification needs a company that reported after the close that night **and** has a story in the feed. Check it:

  ```bash
  B=https://pocket-api.angler.network
  for T in $(curl -s $B/after-hours | jq -r '[.items[].ticker]|unique|range(0; length; 50) as $i|.[$i:$i+50]|join(",")'); do
    curl -s "$B/earnings-events?tickers=$T" | jq -r '.events[].ticker'
  done
  ```

  If it prints a ticker, open one of its stories and tap **Follow**. If it prints nothing, skip the earnings row (on
  9 December at 04:40 UTC it printed nothing: GME reported on 8 December, but had no After Hours story).

- Screen recording on, Do Not Disturb off, a clean home screen.

## Click path

| Time         | Screen and action                                                                                                          | What is on screen (live on 9 Dec, 02:33 UTC)                                                                                                                                                                                                                                                                                                                                                                 | Say                                                                                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0:00 to 0:15 | Home screen with the **After Hours widget**                                                                                | "Market closed · opens Wed, 2:30 PM UTC · what the chain says", NVDA and the move since the last close                                                                                                                                                                                                                                                                                                       | "When the stock market is closed, the chain is not."                                                                                                                                                                                     |
| 0:15 to 0:35 | Open the app: the **After Hours** tab                                                                                      | First card NVDA · NVIDIA, "Market closed · opens Wed, 2:30 PM UTC" (the time zone of the phone), headline "HOUSE NDAA TO BLOCK NVIDIA BLACKWELL CHINA SALES FOR 18 MONTHS", "On Solana since Tue close +0.17%", "Since the article −0.30%", liquidity about $3,979,000, "24 more stories about NVDA" (the count of the other NVDA stories). Below: ANT (−1.52% since the close), TSLA (−0.94%), LLY (+0.46%) | "News about listed companies that broke while their exchange was closed, and what the tokenized stock did on Solana since the close and since the article. Data by CoinGecko."                                                           |
| 0:35 to 1:05 | Tap the NVDA card: the **story** screen                                                                                    | NVIDIA xStock, the price (about $129.9), "Top pool price on Solana · liquidity …", "x1.0028 adjusted, Token-2022", the 24 h chart, Following / Buy / Sell at the bottom                                                                                                                                                                                                                                      | "The tokenized stocks are Token-2022 mints with a multiplier for splits and dividends. We read it from the chain and divide, candle by candle, so a split is never a fake move." Tap **7d** once to show the range.                      |
| 1:05 to 1:35 | Tap **Buy**, type 10 (USDC), tap **Get a quote**                                                                           | Amount, the quote (NVDAx out), price impact, route, "Powered by Jupiter · Swap API v2", **Confirm in wallet**                                                                                                                                                                                                                                                                                                | "The backend asks Jupiter for the route, simulates the exact transaction, sizes its compute and priority fee, and the wallet signs it through Mobile Wallet Adapter." Tap **Confirm in wallet**, show the wallet prompt, tap **Cancel**. |
| 1:35 to 2:05 | Settings → **Send test alert**, press Home, pull the shade                                                                 | "Test: NVDA … on Solana · Market closed · <headline>", with a **Buy** button                                                                                                                                                                                                                                                                                                                                 | "Followed and held stocks get a notification when news breaks after hours, with a Buy button that opens the prepared swap." Tap **Buy**: the swap screen opens with the amount and the quote. Go back.                                   |
| 2:05 to 2:20 | Shade: the **earnings night** notification, only if the check under "Before you record" printed a ticker that you followed | One ongoing notification "<ticker> reported after the close" with the price on Solana and the move since the release                                                                                                                                                                                                                                                                                         | "Earnings from SEC EDGAR: one notification for the night, updated in place, until the open." If the check printed nothing, skip this row and give its 15 seconds to the story screen.                                                    |
| 2:20 to 2:40 | **Portfolio** tab with the connected Seeker wallet                                                                         | The `.skr` name and the Seeker badge, SKR in the list when the wallet holds it, total value and 24 h change, "Powered by CoinGecko API"                                                                                                                                                                                                                                                                      | "And the wallet side: what your tokens are worth, what moved them, the news about them." Tap one holding: token screen with chart and news.                                                                                              |
| 2:40 to 3:00 | Home screen: the **Portfolio widget** next to the After Hours widget; end on the app icon                                  | Value, 24 h change, the biggest mover                                                                                                                                                                                                                                                                                                                                                                        | "Angler Pocket: After Hours for tokenized stocks on Solana. Built on the CoinGecko API, for Solana Seeker."                                                                                                                              |

## If something differs on the day

- The market is open: the cards say "Market open" and the headline is not an after-hours move; record when it is closed
  (see "Before you record").
- The wallet holds too little USDC: the quote shows "Your wallet holds …; this buy needs …" and the Confirm button is off.
  That is by design (a transaction that would fail is never offered); fund the wallet or say so in the voice-over.
- No company in the feed reported after the close that night: skip the earnings row.
- The widget shows an older time: Android refreshes it at most every 30 minutes; open the app once before recording.
