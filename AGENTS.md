# Angler Pocket: Agent Instructions

These instructions apply to every coding agent and contributor. Read them before you change anything.

## Product

Angler Pocket is a native Android app for Solana Seeker.

Headline feature, "After Hours": news about a listed company breaks while its stock exchange is closed (night, weekend, holiday). There is no regular-session price, but the tokenized stock on Solana trades. The app shows the news and that the market is closed. It shows the tokenized stock's move on Solana since the last exchange close and since the article, and its liquidity. The user can buy or sell through the wallet. The app sends a notification for stocks the user follows or holds. A home-screen widget shows "market closed: what the chain says" for those stocks.

The wallet side stays and keeps working. The user connects a Solana wallet and sees what the tokens are worth, why they moved and the news about them. A notification arrives when news about a held token breaks, with the price reaction. A widget shows the portfolio.

Data:

- Coingecko API: token prices, onchain token data, OHLCV, wallet PnL, and the tokenized stocks on Solana (categories such as `xstocks-ecosystem`, coin platforms for the Solana mint). Coingecko data is the core of the product.
- Angler API: crypto and finance news, tagged with coins and with equity entities that carry tickers (our existing news product, used as an external API).
- Solana: the wallet (Mobile Wallet Adapter or Seeker Connect), onchain token balances, swaps signed in the wallet.
- Exchange hours: from a maintained exchange-calendar source, never a hand-written holiday list.
- The map from an equity ticker to its tokenized tokens on Solana is generated from Coingecko data, never a hand list.

Built for the Long Tail hackathon (Coingecko API x Superteam), Seeker Mobile Apps track, 1 to 15 December 2026.

## Hard requirements (from the track rules)

- Native Android app. Scaffolded with `npx solana-mobile@latest create` from an official template (templates.solanamobile.com). No wrapped web app, no PWA, no Bubblewrap, no webshell.
- Connect and sign through Mobile Wallet Adapter or Seeker Connect. The flow must work when a judge installs the APK on a device or an emulator with the Fake Wallet.
- No API key in the APK. The app talks only to our backend (`apps/api`); the backend holds the Coingecko and Angler keys.
- Coingecko data is attributed wherever it is shown (https://brand.coingecko.com/resources/attribution-guide).
- The README has: setup steps, `.env.example`, "How Coingecko API is used", "How Solana Mobile is used", 2 to 4 screenshots or GIFs.
- A judge must be able to run it from the README. Every feature that needs Angler data also works in demo mode from recorded fixtures in the repo.

## Principles

- KISS, YAGNI, DRY. Build what the demo and the user need, nothing more. No speculative options, no abstractions with one caller.
- No god class, no god function, no god component. One module does one thing. A file over about 250 lines is a sign to split it.
- UI: small components with typed props. Screens compose components; components do not fetch data. Data access lives in hooks and a typed API client.
- Use the latest stable, secure versions of every tool and library. Check the current version before you add a dependency; do not trust memory. Prefer well-maintained libraries and UI kits over hand-written equivalents.
- No hardcoded data lists, magic numbers or URLs in code. Configuration comes from env (backend) or one typed config module (app).
- Strict TypeScript. No `any`. Validate every external response at the boundary (Coingecko, Angler, RPC) with a schema.
- Comments only for a reason that the code cannot show. Never narrate code.

## Layout

| Path              | What                                                        |
| ----------------- | ----------------------------------------------------------- |
| `apps/mobile`     | The Android app (Expo, React Native)                        |
| `apps/api`        | The backend: Coingecko and Angler proxy, push notifications |
| `packages/shared` | Types and schemas used by both apps                         |
| `docs/`           | Architecture and decisions; one topic per file              |

## Git and pull requests

- `main` is protected. Work on a branch `<type>/<short-kebab>` and open a pull request.
- Commits and PR titles: Conventional Commits, one line, 72 characters or fewer, describe the effect.
- No `Co-Authored-By`, no "Generated with", no AI footer, no emoji in commits or pull requests.
- One pull request solves one problem, with its code, tests and docs.

## Secrets

- Never commit a secret. `.env` files are ignored; `.env.example` holds fake values only.
- Run `gitleaks git --staged` (or the pre-commit hook) before every commit. A leaked key removes the entry from the hackathon.
- Never print a secret in logs, in the app, or in a PR.

## Tests

Few tests, each able to catch a regression that matters: the API client schemas, the portfolio and PnL math, the notification matching. Run lint, typecheck and tests before you push.
