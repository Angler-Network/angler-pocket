# App identity for wallets

A wallet shows the name, the icon and the origin of the app that asks to connect. Mobile Wallet Adapter says that a native
app proves its identity with Digital Asset Links: the origin of the identity URI serves `/.well-known/assetlinks.json`, and
that file names the package and the signing certificate of the app. Without it the wallet sheet says "Verification failed".

## What the app sends

`identity` in `apps/mobile/src/config.ts`: the name "Angler Pocket", the URI (the origin of `EXPO_PUBLIC_API_URL`, for
the release build `https://pocket-api.angler.network`) and the icon `app-icon.png`, relative to the URI and with no leading
slash (`APP_ICON_FILE` in `packages/shared`). The same origin is the `uri` of
the Sign-In With Solana message; its `domain` is the host of the same origin.

## Why the icon has no leading slash

Mobile Wallet Adapter says that `identity.icon` is relative to `identity.uri`, and the client library refuses an absolute
one. The Fake Wallet draws the icon from `Uri.withAppendedPath(identityUri, icon.encodedPath)`
([`SignInFragment.kt` L54-L62](https://github.com/solana-mobile/mobile-wallet-adapter/blob/6dd6f876ca97b6a7b0c56f064c0c3b85ced9c3fd/android/fakewallet/src/main/java/com/solana/mobilewalletadapter/fakewallet/ui/authorizedapp/SignInFragment.kt#L54-L62)).
That method puts a `/` between the two parts, so `/app-icon.png` gives `https://pocket-api.angler.network//app-icon.png`,
which our backend answers with 404, and the sheet shows a broken image. `app-icon.png` gives the right address. The Fake
Wallet loads it with Coil, with the SVG decoder added (`SignInFragment.kt` L130-L145), so PNG and SVG both work. The Mobile Wallet Adapter test app also
sends `favicon.ico`, with no slash
([`MainViewModel.kt` L643-L646](https://github.com/solana-mobile/mobile-wallet-adapter/blob/6dd6f876ca97b6a7b0c56f064c0c3b85ced9c3fd/android/fakedapp/src/main/java/com/solana/mobilewalletadapter/fakedapp/MainViewModel.kt#L643-L646)).
`packages/shared/src/identity.test.ts` keeps the rule.

## What the backend serves

`apps/api/public/` holds two files. The API loads them when it starts and serves them (`src/routes/site/identity.ts`), so the
deploy of the API publishes them. They are in the image (`COPY apps/api/public` in the Dockerfile).

| Path                           | File                              | Content                                                                           |
| ------------------------------ | --------------------------------- | --------------------------------------------------------------------------------- |
| `/.well-known/assetlinks.json` | `apps/api/public/assetlinks.json` | One `android_app` statement: package `network.angler.pocket`, the release SHA-256 |
| `/app-icon.png`                | `apps/api/public/app-icon.png`    | The app icon, 192 by 192 px, cut down from `apps/mobile/assets/images/icon.png`   |

The relation is `delegate_permission/common.handle_all_urls`, the one Android uses for App Links.

## The certificate fingerprint

The fingerprint is the SHA-256 of the certificate that signs the release APK. Read it from a release build:

```bash
apksigner verify --print-certs angler-pocket-<tag>-arm64-v8a.apk | grep SHA-256
```

and write it with a colon after every two characters, in capitals. The two ABIs of a release and the
`v0.1.0` build are signed with the same key (`49:A3:17:...:84:49`). A debug build or a build signed with another key has
another fingerprint: a wallet then says "Verification failed" for it, and the app still works. To check a debug build, add
its fingerprint to the same statement.

## How the Fake Wallet decides "Verification successful"

The Fake Wallet checks the app, and the check can pass, so "Verification failed" is a real result, not a fixed label. For
an app that starts the wallet with `startActivityForResult` (ours does) it runs `AndroidAppPackageVerifier.verify(callingPackage, identity.uri)`
([`ClientTrustUseCase.kt` L63-L89](https://github.com/solana-mobile/mobile-wallet-adapter/blob/6dd6f876ca97b6a7b0c56f064c0c3b85ced9c3fd/android/fakewallet/src/main/java/com/solana/mobilewalletadapter/fakewallet/usecase/ClientTrustUseCase.kt#L63-L89)).
The sheet says "Verification failed" when any of these is not met (the sources are in
[`digital-asset-links-android`](https://github.com/solana-mobile/digital-asset-links-android/tree/55f8cce3f5b4b310b6738a2daa65b74c8ed2f640/digitalassetlinks/src/main/java/com/solana/digitalassetlinks)):

| Condition                                                                                                 | Ours                                                         |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| The identity URI is `https` (`AndroidAppPackageVerifier` L56)                                             | `https://pocket-api.angler.network`                          |
| `https://<host>/.well-known/assetlinks.json` answers 200, with no redirect (`URISourceVerifier` L141)     | 200, no redirect                                             |
| The content type is exactly `application/json`, no charset (`URISourceVerifier` L147-L150)                | `application/json`, tested in `routes/site/identity.test.ts` |
| The document is at most 50 KB, and it comes within 1 second to connect and 1 second to read (L21-L22)     | 0.3 KB                                                       |
| A statement with `delegate_permission/common.handle_all_urls`, namespace `android_app`, the package       | `network.angler.pocket` (tested against `app.json`)          |
| The SHA-256 of the signing certificate of the installed app is in `sha256_cert_fingerprints`              | The release key; a debug or CI-signed build has another one  |
| All of it is done within 3 seconds, else the state is "failed" (`MobileWalletAdapterViewModel` L571-L573) | One request, about 0.2 s from a fast network                 |

The Fake Wallet logs the branch it took, under the tag `ClientTrustUseCase`: "Package verification failed" (an
exception: network, certificate, or the file), "App-scoped authorization failed" (the check ran and the fingerprint or the
package did not match) and "App-scoped authorization succeeded". It does not log the cause of the exception.

## Check after a deploy

```bash
curl -si https://pocket-api.angler.network/.well-known/assetlinks.json | head -n 5   # 200, application/json, no redirect
curl -sI https://pocket-api.angler.network/app-icon.png                              # 200, image/png
```

```bash
curl -sI https://pocket-api.angler.network//app-icon.png | head -n 1   # 404: the address of a wallet that joins "/app-icon.png"
```

On a device: connect the app to the Fake Wallet, Phantom or the Seeker wallet. The sheet shows the icon, the name and the
host `pocket-api.angler.network` (`docs/operate/device-checklist.md`, 2.0). Read `adb logcat -s ClientTrustUseCase` for the
verdict of the Fake Wallet: an emulator with no network, or with a wrong clock (the TLS handshake fails), fails the same
way as a wrong fingerprint. "App-scoped authorization failed" with no "Package verification failed" before it means that
the file loaded and no fingerprint in it matched the certificate of the installed app.

On 13 December 2026 the Fake Wallet said "Verification failed" for the release APK of v0.2.4 while Google's check
confirmed the statement. Google's check only echoes the file; it does not compare it with the APK. The file had two
bytes swapped (`83:0C:3D` and `8D:4B:E1` instead of `83:0D:3C` and `8B:E4:D1`). The `release-apk` workflow now compares
the certificate of the APK it built with the file and stops when they differ.
Google also offers a check: `https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://pocket-api.angler.network&relation=delegate_permission/common.handle_all_urls`.
