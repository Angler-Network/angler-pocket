# App identity for wallets

A wallet shows the name, the icon and the origin of the app that asks to connect. Mobile Wallet Adapter says that a native
app proves its identity with Digital Asset Links: the origin of the identity URI serves `/.well-known/assetlinks.json`, and
that file names the package and the signing certificate of the app. Without it the wallet sheet says "Verification failed".

## What the app sends

`identity` in `apps/mobile/src/config.ts`: the name "Angler Pocket", the URI (the origin of `EXPO_PUBLIC_API_URL`, for
the release build `https://pocket-api.angler.network`) and the icon path `/app-icon.png`. The same origin is the `uri` of
the Sign-In With Solana message; its `domain` is the host of the same origin.

## What the backend serves

`apps/api/public/` holds two files. The API loads them when it starts and serves them (`src/routes/identity.ts`), so the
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

## Check after a deploy

```bash
curl -si https://pocket-api.angler.network/.well-known/assetlinks.json | head -n 5   # 200, application/json, no redirect
curl -sI https://pocket-api.angler.network/app-icon.png                              # 200, image/png
```

On a device: connect the app to the Fake Wallet, Phantom or the Seeker wallet. The sheet shows the icon, the name and the
host `pocket-api.angler.network`, and the status is not "Verification failed" (`docs/device-checklist.md`, 2.0).
Google also offers a check: `https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://pocket-api.angler.network&relation=delegate_permission/common.handle_all_urls`.
