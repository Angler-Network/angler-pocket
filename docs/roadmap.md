# Roadmap

Deadline: 15 December 2026, 23:59 UTC. The demo path comes first; polish comes after it works end to end.

## Phase 1: foundation (8 to 9 December)

- Scaffold `apps/mobile` with `npx solana-mobile@latest create` (Expo template). Wallet connect and sign work on an emulator with the Fake Wallet.
- Workspace: package manager, TypeScript strict, lint, format, typecheck, tests, CI on GitHub Actions, gitleaks.
- `apps/api`: health endpoint, typed config from env, Coingecko client with schema validation, Angler client, demo mode from fixtures.
- `docs/architecture.md`: components, data flow, why each library.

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
- 3-minute demo video: wallet connect, portfolio, a news push, the widget.
- Submission on Superteam Earn.
