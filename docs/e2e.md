# End-to-end tests on Android

The workflow `.github/workflows/e2e-android.yml` builds the debug app on the GitHub runner, starts the API in demo mode
with no keys, and drives the app on an emulator with Maestro. The build and the emulator never run on our machines.

## What the run does

1. `expo prebuild` and Gradle build the debug app (a development build). Metro serves its JavaScript.
2. The API runs from `apps/api/.env.example` (no keys, so demo mode with recorded fixtures) with the rate limit raised. A
   demo API asks neither Coingecko, Jupiter nor the chain, so the run needs nothing outside the runner.
3. `apps/mobile/.maestro/run-e2e.sh` installs the app and the Solana Mobile Fake Wallet, runs the flows in
   `.maestro/flows`, stops the API, and runs the flow in `.maestro/edge` for a dead server.

## What it tests, and what it does not

The run drives the **debug development client**, whose JavaScript comes from Metro on the runner. It does not drive the
release APK. The release build refuses an `http://` API URL (Android blocks cleartext outside debug builds), and an `https://`
API on the runner would need a certificate that the emulator trusts. The release APK is covered by the `release-apk`
workflow, which builds and signs it, and by the acceptance pass on a device. So the flows prove the screens, the data flow
and the wallet handshake of the app, not the packaging of the release.

## Flows

| Flow                  | What it proves                                                                                                                                                                                       |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `after-hours`         | the Markets home: the clock header, the recorded as-of line, a row per stock, the News segment, a story, Follow and Unfollow (the empty Following segment before and after)                          |
| `empty-states`        | no wallet: Portfolio and the News screen each say "No wallet connected" and offer to connect                                                                                                         |
| `portfolio-and-token` | the sample wallet, its holdings, the news about them, a token screen by deep link, back to the news                                                                                                  |
| `welcome-connect`     | first run: Connect wallet and one tap in the Fake Wallet sheet connect and sign in; the home chip has its check, Settings says "Signed in"                                                           |
| `welcome-cancelled`   | first run: the Fake Wallet sheet is declined; the welcome screen says "Connection cancelled"; Look around first opens the home                                                                       |
| `wallet-and-alerts`   | connect the Fake Wallet, send a test alert, see it in the notifications with "Test alert" and the market state in the sub-text, its Buy button opens a quote and stops before the wallet, disconnect |
| `buy-quote`           | Buy from a story: a quote at the recorded price, "Demo mode: no swap is sent.", Confirm disabled                                                                                                     |
| `edge/api-down`       | the API is stopped: the app opens and says that it cannot reach the server                                                                                                                           |

The API under test is in demo mode, which hands no transaction to the wallet, so the run cannot sign a swap and does not
try. The signing path (a quote with a transaction, the Fake Wallet prompt, a declined prompt) needs a live API with keys
and is covered by the unit tests of the swap code and by the acceptance pass on a device.

Home-screen widgets are not driven: Maestro cannot reach the launcher widgets.

## Screenshots for the README

After the flows, `readme-screenshots.sh` runs `readme/readme-screenshots.yaml` on the same app and API (demo mode, the Fake Wallet
connected: the sample wallet cannot sign, so it would stop the swap screen, and the demo API serves the recorded portfolio
for any wallet) and takes seven screenshots at the phone size of the emulator (Pixel 8, 1080x2400), in the order of the README: the
Markets home, a story with its chart and multiplier, the buy quote, the portfolio, a token, News, and Settings with the
alerts. The status bar is the demo status bar of Android (a fixed clock, a full battery). The story is the feed item of a
liquid stock whose token has a multiplier, and the token is the largest holding of the recorded wallet; both are read from the
API, so a new recording needs no change. The images are the artifact `readme-screenshots`. The recording must be of a closed
market (the recorders refuse to run otherwise); on a recording with the market open the script warns, and the images are not
for the README.

## When it runs

On a pull request only when `apps/mobile`, `apps/api`, `packages/shared`, `pnpm-lock.yaml` or the workflow change; on every
push to `main`. The emulator is saved as a cached snapshot (the key names the API level, the ABI and the profile), so only
the first run pays for making it. Each step has its own timeout. The run stops when the Fake Wallet APK does not match its
checksum, or when `maestro --version` is not the pinned version.

## Reports

The artifact `e2e-android` has the JUnit reports, the screenshots of each flow, `logcat.txt`, and the logs of the API,
and Metro.

## Maestro files

Every flow starts with `subflows/open-app.yaml`: a clean start, a wait for the launcher of the development client, then its link to Metro
(`exp+angler-pocket://expo-development-client/?url=...`). Text is matched as a regular expression. Where a label is not
unique (the story row, the buttons of a story, the amount, the quote, the alert switch, Disconnect), the app has a `testID`
and the flow uses `id:`; everything else is matched on the text that the user sees.

Metro serves the bundle under the root of the monorepo (`/apps/mobile/index.bundle?...`), so the workflow asks Metro for the
bundle URL instead of writing it.
