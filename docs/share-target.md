# Share to Pocket

Angler Pocket takes plain text that another app shares. A user who reads "NVDA beats estimates" in a chat or a news app
taps Share, picks Angler Pocket, and lands on the stock.

## What opens

`resolveSharedText` (`apps/mobile/src/features/share/util/resolve-shared-text.ts`) reads the text in this order. The
first way that finds something decides.

| Order | What it looks for                                                                     | Result                                 |
| ----- | ------------------------------------------------------------------------------------- | -------------------------------------- |
| 1     | A Solana address (base58, 32 to 44 characters, a valid key)                           | The token screen, no search            |
| 2     | A `$TICKER`, such as `$NVDA` or `$BRK.B`                                              | The stock of that ticker               |
| 3     | A ticker in capitals, such as `NVDA`                                                  | The stock of that ticker               |
| 4     | A word that is the first word of a company name, such as `Nvidia`, in any letter case | The stock of that company              |
| 5     | Nothing                                                                               | Markets, with the search box filled in |

A ticker counts only when the stock search (`GET /stocks/search`) has a stock with exactly that ticker, so "CEO" is not a
stock. A company counts only when its name starts with the word. One stock opens its screen. Two or more open a short list
("Which stock?") with the same rows as the search. A text costs at most `shareTarget.maxLookups` searches, and only its
first `shareTarget.maxTextLength` characters are read (`apps/mobile/src/config.ts`).

## How it is wired

- `expo-share-intent` (a config plugin and a small native module, in `app.json`) adds the `ACTION_SEND` filter for
  `text/plain` to the main activity and hands the text to JavaScript. The iOS part is off.
- `ShareIntentProvider` wraps the app in `src/app/_layout.tsx`. `useOpenSharedText` pushes `/share?text=...` when the text
  arrives, the navigator is ready and the welcome screen is gone. A share that comes while the welcome screen is up
  waits and lands after it.
- `/share` (`ShareFeatureEntry`) resolves the text and replaces itself with the stock or token screen, so back leads to
  where the user was. For no match it goes back to Markets with the text in the search box.
- A cold start and a warm start both work: the module keeps the intent until the app reads it.

## Check it on a device

The change is native (a manifest entry and a module), so it needs a build, not a bundle swap. Run these on an emulator or a
phone with the release build. Quote the text twice: once for your shell, once for the shell on the device.

```bash
adb shell am start -a android.intent.action.SEND -t text/plain -p network.angler.pocket \
  --es android.intent.extra.TEXT "'NVDA beats estimates'"                      # the NVDA screen
adb shell am start -a android.intent.action.SEND -t text/plain -p network.angler.pocket \
  --es android.intent.extra.TEXT "'So11111111111111111111111111111111111111112'"   # the token screen
adb shell am start -a android.intent.action.SEND -t text/plain -p network.angler.pocket \
  --es android.intent.extra.TEXT "'NVDA and AMD both up'"                      # the list: NVDA, AMD
adb shell am start -a android.intent.action.SEND -t text/plain -p network.angler.pocket \
  --es android.intent.extra.TEXT "'good morning everyone'"                     # Markets, search with the text
```

For a cold start, run `adb shell am force-stop network.angler.pocket` first. On a fresh install the welcome screen shows
first: tap **Look around first**, and the share lands.
