# Roadmap

Deadline: 15 December 2026, 23:59 UTC. The demo path (After Hours, then the wallet portfolio) comes first; polish comes after it works end to end.

## Phase 1: foundation (8 to 9 December)

- Scaffold `apps/mobile` with `npx solana-mobile@latest create` (Expo template). Wallet connect and sign work on an emulator with the Fake Wallet.
- Workspace: package manager, TypeScript strict, lint, format, typecheck, tests, CI on GitHub Actions, gitleaks.
- `apps/api`: health endpoint, typed config from env, Coingecko client with schema validation, Angler client, demo mode from fixtures.
- `docs/architecture.md`: components, data flow, why each library.

## Headline: After Hours (8 to 12 December, top priority)

Added on 8 December on top of the existing features; nothing built is dropped. Its path (equity news, market closed, the move on Solana, a buy through the wallet) is the demo path.

- Ticker map: from an equity ticker to its tokenized tokens on Solana, generated from Coingecko data (tokenized-stock categories, coin platforms for the Solana mint, name and symbol structure). Never a hand list. Measure and report how many map cleanly.
- Market hours: open or closed per exchange from a maintained exchange-calendar source; last close time.
- Move on Solana since the last exchange close and since the article, from the tokenized token's own price history (Coingecko), plus its liquidity.
- API: news about equities (Angler equity entities) joined with the ticker map, the market state and the moves; demo mode from recorded fixtures.
- App: the After Hours tab as the first tab (news, "market closed", moves, liquidity), follow a stock, buy or sell through the wallet.
- Notification for followed or held stocks when news breaks while their market is closed. It extends the Phase 3 news notification code.
- Widget: "market closed: what the chain says" for followed or held stocks. It is the same widget as the Phase 3 portfolio widget, with a second view.

## Phase 2: demo path (9 to 11 December)

- Portfolio screen: tokens in the connected wallet, value, 24 h change, PnL (Coingecko onchain prices and wallet data).
- Token screen: price chart (OHLCV), liquidity, and the news about the token with the price reaction after each article.
- News feed for held tokens.

## Phase 3: phone-only features (11 to 13 December)

- Push notification when news about a held token arrives, with the price move since publication.
- Home-screen widget with the portfolio value and the top mover.
- Seeker extras where cheap: SKR balance, Seeker Genesis Token check.

## Phase 4: ship (13 to 15 December)

- Backend deployed on a public HTTPS endpoint.
- Signed release APK attached to a GitHub release.
- README complete: setup, "How Coingecko API is used", "How Solana Mobile is used", screenshots.
- 3-minute demo video: After Hours first (weekend news, the tokenized stock's move on Solana, the push, a buy through the wallet, the widget), then the wallet portfolio and its news.
- Submission on Superteam Earn.
