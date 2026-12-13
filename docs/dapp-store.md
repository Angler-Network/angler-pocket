# Solana dApp Store readiness

Angler Pocket is not in the Solana dApp Store yet. This page lists what is ready and what is missing, against the
requirements of the dApp Store publishing guide ([prepare your dApp](https://docs.solanamobile.com/dapp-publishing/prepare),
[submit a new app](https://docs.solanamobile.com/dapp-publishing/submit-new-app)). The guide is the source: check it again
before a submission, because it changes.

## Ready

| Requirement                                    | State                                                                                                                                                               |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A release APK signed with its own key          | Every release is built by the `release-apk` workflow and signed with one release key. The certificate is listed in the app identity file ([identity](identity.md)). |
| A stable package name                          | `network.angler.pocket`.                                                                                                                                            |
| Connect and sign through Mobile Wallet Adapter | Connect and Sign-In With Solana in one wallet sheet, checked with the Fake Wallet on a clean emulator ([device checklist](device-checklist.md)).                    |
| App identity a wallet can verify               | `/.well-known/assetlinks.json` and `app-icon.png` on the API origin; the release workflow compares the APK certificate with the file.                               |
| Screenshots: at least 4, one orientation       | Four portrait stills of 1080 x 2400, the same aspect ratio ([screenshots](screenshots.md)).                                                                         |
| A preview video of at least 720 p              | The demo loop of the website is 720 x 1560 `.mp4` (8 s).                                                                                                            |
| Icon source                                    | `apps/mobile/assets/images/icon.png` is 1024 x 1024; the store takes 512 x 512.                                                                                     |
| Source and a license                           | This repository, with a `LICENSE`.                                                                                                                                  |
| A download that does not need a key            | The APK talks to the hosted backend only; no API key is in the APK (the unzipped release APKs were scanned for secrets on 13 December 2026: none).                  |

## Missing

| Requirement                                | What is left                                                                                                                                                                 |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Publisher account on the publisher portal  | Not created. It needs an identity check of the publisher by the portal, done by the owner of the account.                                                                    |
| Publisher, app and release NFTs on mainnet | Not minted. The `dapp-store` command line tool mints them from a `config.yaml` and a Solana keypair that pays the fees. Writing that file is a small change.                 |
| A funded publisher keypair                 | Not made. Minting costs SOL; no money is spent from this repository.                                                                                                         |
| Banner graphic, 1200 x 600                 | Not made. The store requires it. The website hero and the icon are the source.                                                                                               |
| Icon at 512 x 512                          | An export of the 1024 x 1024 source.                                                                                                                                         |
| Store text                                 | A long description, a short description, release notes and a "what's new" line, written for the store. The README and `docs/project-description.md` have the facts.          |
| Content declarations                       | A privacy statement for the store form: the app keeps the wallet address and the followed tickers on the phone and sends the wallet address to our backend to read balances. |
| Review of the signing key                  | The store wants a unique key. The release key is unique to this app; the store reads its certificate from the release NFT.                                                   |
| The listing review itself                  | Done by the store team after the submission; it can ask for changes.                                                                                                         |

## Order of work

1. Export the icon at 512 x 512 and draw the 1200 x 600 banner.
2. Write `dapp-store/config.yaml` for the release that is current, with the four stills and the video.
3. Create the publisher account and a publisher keypair, and fund it (the owner decides the spend).
4. Mint the NFTs with `npx dapp-store`, then submit the release from the portal.
