# The landing page

https://pocket.angler.network is one static page about the app. The API serves it: a request whose host is
`LANDING_HOST` gets the page, and every other request is the API. One container serves both, and the tunnel sends both
host names to it.

| Path        | What                                                                                                                                                      |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`         | The page: `apps/api/public/landing/index.html` with the links, the release line and the video block put in                                                |
| `/download` | A redirect to the arm64 APK of the latest release; the button and the QR code point here, so they never go stale                                          |
| `/assets/*` | The files of `apps/api/public/landing/`: Sora (latin subset, 400 and 600), the Angler mark, the QR code, the OG image and four screens of the release APK |

The release line ("v0.2.2 · 60 MB · Android, arm64 · 13 Dec 2026") comes from the GitHub REST API
(`LANDING_RELEASE_API_URL`), kept for `LANDING_RELEASE_TTL_SECONDS`. When GitHub cannot be read, the line and the button
point to the releases page instead.

The demo video block is empty until `LANDING_VIDEO_URL` is set to an embed URL.

The look follows the Angler landing: the pill navigation, the headline with one accent word, the glow, phone frames and
cards on the dark navy. The page is about 40 KB without the screenshots. It loads no script.

The QR code encodes `https://pocket.angler.network/download`. Regenerate it only if the host changes.
