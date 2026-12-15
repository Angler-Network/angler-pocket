# Solana dApp Store readiness

Angler Pocket is not in the Solana dApp Store yet. This page lists what is ready and what is missing, against the current
publishing guide ([submit a new app](https://docs.solanamobile.com/dapp-store/submit-new-app), [listing page
guidelines](https://docs.solanamobile.com/dapp-store/listing-page-guidelines)). The store is published through the
[Publisher Portal](https://publish.solanamobile.com), a web form: there is no config file to write. The guide is the source;
check it again before a submission, because it changes.

## Ready

| Requirement                                                      | State                                                                                                                                                                                                                                        |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A release APK signed with its own key, `arm64-v8a`, at most 2 GB | Every release is built by the `release-apk` workflow and signed with one release key (not used for any other store). The arm64 APK is about 63 MB. The certificate is listed in the app identity file ([identity](../features/identity.md)). |
| A stable package name                                            | `network.angler.pocket`.                                                                                                                                                                                                                     |
| Connect and sign through Mobile Wallet Adapter                   | Connect and Sign-In With Solana in one wallet sheet, checked with the Fake Wallet on a clean emulator ([device checklist](device-checklist.md)).                                                                                             |
| App identity a wallet can verify                                 | `/.well-known/assetlinks.json` and `app-icon.png` on the API origin; the release workflow compares the APK certificate with the file.                                                                                                        |
| A public website about the app                                   | https://pocket.angler.network.                                                                                                                                                                                                               |
| Terms of service and privacy policy, each on a public HTTPS page | https://pocket.angler.network/terms and https://pocket.angler.network/privacy.                                                                                                                                                               |
| Icon 512 x 512 with a background, banner 1200 x 600              | `dapp-store/icon-512.png` and `dapp-store/banner-1200x600.png`.                                                                                                                                                                              |
| Name, short description, long description, what's new            | `dapp-store/listing.md`, with the limits of the form checked.                                                                                                                                                                                |
| Screenshots, 4 to 8, the first portrait 9:16                     | `dapp-store/screenshots/`: five stills of 1080 x 1920 from the release APK v0.2.6 (Markets, a stock, the alert rule, the quote, the wallet signed in), each under 300 KB.                                                                    |
| Source and a licence                                             | This repository, with a `LICENSE`.                                                                                                                                                                                                           |

## Missing

| Requirement                                | What is left                                                                                                                                                                |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Publisher account on the portal            | Not created. The portal verifies the identity of the publisher (an individual or a company); the owner of the account does it.                                              |
| A publisher wallet with a little SOL       | Not made. The portal mints the App NFT and the release records from the publisher wallet, and each of them costs a transaction fee. No money is spent from this repository. |
| The listing review                         | Done by the store team after the submission, in the order of arrival; it can ask for changes.                                                                               |
| A contact and a support email for the form | To be chosen by the owner of the account.                                                                                                                                   |

## Order of work

1. Create the publisher account and the publisher wallet, and fund the wallet (the owner decides the spend).
2. Fill the form from `dapp-store/listing.md` and upload the files of `dapp-store/`.
3. Press Save and approve the transaction in the wallet (the App NFT).
4. Create a new version: upload the arm64 APK of the latest release, paste the notes, press Submit, and approve each
   transaction the portal asks for.
