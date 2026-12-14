# Listing text for the Solana dApp Store

The fields of the publisher portal form, ready to paste. Limits are from the
[listing page guidelines](https://docs.solanamobile.com/dapp-store/listing-page-guidelines).

| Field             | Value                                                     | Limit                                                                        |
| ----------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------- |
| App name          | Angler Pocket                                             | 25 characters                                                                |
| Short description | After-hours tokenized stocks on Solana                    | 50 characters                                                                |
| Package name      | `network.angler.pocket`                                   | exact, case-sensitive, cannot change                                         |
| App website       | https://pocket.angler.network                             | public HTTPS page                                                            |
| Terms of service  | https://pocket.angler.network/terms                       | public HTTPS page                                                            |
| Privacy policy    | https://pocket.angler.network/privacy                     | public HTTPS page                                                            |
| Icon              | `icon-512.png`                                            | 512 x 512, a background colour, no transparency                              |
| Banner            | `banner-1200x600.png`                                     | 1200 x 600                                                                   |
| Screenshots       | `screenshots/`                                            | 4 to 8, the first portrait 9:16, the others the same size, at most 3 MB each |
| APK               | `angler-pocket-<tag>-arm64-v8a.apk` of the latest release | signed with the release key, `arm64-v8a`, at most 2 GB                       |

## Long description

Wall Street closes at 4 PM ET. Solana does not close.

Angler Pocket shows what tokenized stocks do on Solana after the regular US session ends: the price, the move since the pool price at the market close, the liquidity of the pool, and the news behind it. When news breaks about a stock you follow or hold, the app alerts you with the move and a Buy button that opens the quote, one tap before your wallet. Nothing is signed from a notification.

- Markets: every tokenized stock with a real pool, the biggest moves first.
- Stories with their time in UTC and a link to the original article.
- Buy and sell through your wallet with Mobile Wallet Adapter; the quote shows the least you receive and the slippage.
- Alerts from a background check about every 15 minutes, and two home-screen widgets.
- Share a news link into the app: it shows the earliest publication that Angler holds for the story and the move of the stock token since then.
- Under a story: where the stock trades, its tokenized versions, and how two of them moved over the same window since the headline.
- Wallets: wallets that bought a token before news about it, how often the price followed in the next hour, and an alert when a wallet you follow buys. A correlation, not knowledge of anything.
- Connect and Sign-In With Solana in one wallet sheet; Seeker `.skr` names and the Genesis badge are shown.

Prices and moves are data by CoinGecko. The next open estimate is an experiment. Nothing here is investment advice.

## What's new in this release

Use the notes of the release the APK comes from, for example v0.2.8: the story and the quote of an alert say what changed since the alert (the price then and now, and the newer stories); a news link shared into the app shows the oldest publication that Angler holds for the story and the move since it; a story shows how two tokenized versions of the stock moved over the same window; a tap on an alert closes an open sheet before it opens the screen. Still in the app: the wallet sheet says "Verification successful"; the quote shows the least you receive, the slippage and its age; stories show their time and the original article; alerts say when they were published and seen; CoinGecko attribution and the data time next to prices.
