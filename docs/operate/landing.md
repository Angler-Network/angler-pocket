# The landing page

https://pocket.angler.network is one page about the app. The API serves it: a request whose host is `LANDING_HOST` gets
the page, and every other request is the API. One container serves both, and the tunnel sends both host names to it.

| Path        | What                                                                                                                                             |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/`         | The page: `apps/api/public/landing/index.html` with the links, the release line, the band of stocks, the alert cards and the demo section put in |
| `/download` | A redirect to the arm64 APK of the latest release; the buttons and the QR code point here, so they never go stale                                |
| `/assets/*` | The files of `apps/api/public/landing/`: Sora (latin subset, 400 and 600), the Angler mark, the QR code, the OG image and the scripts            |

The release line ("v0.3.1 · 63 MB · Android, arm64 · 15 Dec 2026") comes from the GitHub REST API
(`LANDING_RELEASE_API_URL`), kept for `LANDING_RELEASE_TTL_SECONDS`. When GitHub cannot be read, the line and the button
point to the releases page instead. The page may show a release up to one lookup old (30 seconds); `/download` waits for
the lookup once it has expired and is never cached (`cache-control: no-store`), so the first download after a new release
already gets the new APK.

Every route answers `HEAD` as it answers `GET`, without the body. The assets may be cached for a day, by the edge and by
the browser, so the page links each one with the hash of its content (`/assets/site.js?v=3f9c…`): a deploy that changes a
file changes its URL, and nobody is served the old file.

## The hero loop and the demo video

The hero shows the app itself: a loop of 8 to 15 seconds, recorded on a phone screen at its native 1080 x 2340 (9:19.5),
of an alert for NVDA, the quote that Buy opens and the after-hours board. It plays muted in a phone frame of the same
ratio, so it never stretches. The files are `demo-loop.webm` (VP9), `demo-loop.mp4` (H.264, faststart) and
`demo-loop-poster.webp`, 720 px wide, sharp at 2x. `site.js` puts the sources in only when the phone nears the screen,
so the page does not load the video up front; with `prefers-reduced-motion` the poster stays and the video waits for a
tap. Files are served with byte ranges, which Safari needs to play a video. The alert cards sit just below the hero.

"Watch the demo" is for the full demo video. It shows only when `DEMO_VIDEO_URL`, a page to watch the video, is set:
the footer links to it, and a section under the app plays it at 16:9. The page cannot put a watch page in a frame, so the
server turns a YouTube link (`youtube.com/watch?v=`, `youtu.be/`) or a Vimeo link into the player URL
(`LANDING_YOUTUBE_EMBED_URL`, `LANDING_VIMEO_EMBED_URL`, then the video id). A link to any other host shows as a 16:9 card
that opens it.

## Live data on the page

The page reads the board and the After Hours feed that the API already builds (`apps/api/src/landing/landing-market.ts`), each
within `LANDING_MARKET_TIMEOUT_MS`, so a slow read never holds the page:

- The coverage band shows the first `LANDING_MARQUEE_STOCKS` stocks of the board (deep pools first): logo, company,
  ticker and the move on Solana since the last close. When the board cannot be read, the page has no coverage section.
- The alert cards of the hero are the first `LANDING_ALERT_CARDS` stories that `apps/api/src/landing/alert-pick.ts`
  picks: the headline matches none of `LANDING_ALERT_SKIP_PATTERNS` (forecasts and listicles: "can jump", "could",
  "forecast", "price prediction", "top 5", a percentage by a year), and the token moved at least
  `LANDING_ALERT_MIN_MOVE_PCT` percent since the close (the card then shows that move) or else since the news (the card
  says "since the news"). The most important story as Angler rates it comes first, then the largest move, then the
  newest; one story per ticker. A feed read from a recording made before the feed carried the rating orders by move
  alone. With no story picked, one example card in the words of the app stands in.

Every value from the board and the feed is escaped, and only an https logo URL goes into the page.

## The nav, the phones and the footer

- The GitHub button of the nav shows the stars of the repository, read from `LANDING_REPO_API_URL` without a token and
  kept for `LANDING_STARS_TTL_SECONDS` (an hour); a failed read keeps the last count. With no count at all the button shows
  no number: a failed read never shows as 0, and a count of 0 shows no number either, only "GitHub". From a thousand up
  the count reads "1.2k".
- The three phones are not screenshots: the alert, the trade screen and the Markets screen of the app are drawn in HTML
  from the board and the feed when the page is served (`apps/api/src/landing/plates/plates-html.ts`), in the type sizes and
  colours of the app, in a frame of the 9:19.5 ratio of a modern phone. The plate is laid out at the 360 dp width of the
  app and zoomed to the frame, so the type is sharp at any pixel density and the plate never stretches. They show the
  `LANDING_PLATE_ROWS` first stocks of the board, a quote of `LANDING_QUOTE_USDC` USDC for `LANDING_QUOTE_TICKER` with its
  live price and the gap of its pool to all venues, and the top picked story, the one of the first alert card, titled
  with the move it was picked by ("since Fri close", else "since the news"); with no picked story the alert names no move.
  The times on the phones are written in `LANDING_EXCHANGE_TIME_ZONE` (`America/New_York` by default) and named by
  `LANDING_EXCHANGE_ZONE_LABEL` (`ET`).
  A missing value shows as a dash. From a 1400 px wide window the stage is wider and the phones are 1.3 times larger
  (343 px); the frame, its padding and its corners grow with them, so the frame stays 9:19.5.
- The links of the page: `LANDING_REPO_URL` is the repository (the GitHub button, the footer and the releases link).
  `LANDING_API_URL` (`https://pocket-api.angler.network` by default) is the public address of the API; the template can
  use it as `{{api}}`, and no link on the page uses it today.
- The footer is one slim, muted row: the GitHub repository with the same star count as the nav (no number when GitHub
  cannot be read), "Watch the demo" only when `DEMO_VIDEO_URL` is set, "by Angler" with the Angler mark
  (`LANDING_ANGLER_URL`), and "Data by CoinGecko" (`LANDING_COINGECKO_URL`).

## Look and motion

The page follows the Angler landing: the pill navigation with the mark, the centred headline with a rotating word, the
glow and the outline of the mark behind the hero, the alert stack (the landing's news stack, with Pocket's alerts), the
coverage band of logos in two drifting rows, a dark stage of tiles with the app in phone frames, the call to action card
and the slim footer row.

The motion copies the landing's timings and curves:

- Desktop intro: the mark lifts in and out of a loader (0.7 s, curve `0.7,0.2,0.2,1`) while the nav, the copy, the buttons
  and the alert stack enter (0.3 to 0.4 s, curve `0.44,0,0.56,1`; the stack with `back.out(1.1)`).
- Each block slides 20 px up into place as its top comes on screen, siblings 0.1 s apart (0.4 s, `back.out(1.1)`). Only
  the position moves, never the opacity, so every block and every title is readable at every moment, also in a resize or
  a full-page capture.
- The stage settles from 92 % to full size as it scrolls in; the nav hides on the way down and returns on the way up.
- Section titles are always at full ink. The rotating word turns every 2.2 s and the alert stack every 3.4 s.

`site.js` runs the rotating word and the alert stack, and loads GSAP once the first frame is on screen, so the page is
complete and readable without it. With `prefers-reduced-motion`, nothing moves and every element is in place at once;
without scripts, the loader clears itself after 3 s.

GSAP 3.15.1 (`gsap.min.js`, `ScrollTrigger.min.js`, `CustomEase.min.js`) is served from our own copy in
`apps/api/public/landing/`, taken from the `gsap` npm package. It is used under the GSAP Standard "no charge" licence,
https://gsap.com/standard-license; the copyright notice stays at the top of each file.

The page has no screenshots. Without the hero loop it is about 245 KB with GSAP (75 KB of HTML and CSS with the phones and the band, 133 KB of
GSAP), plus the logos of the band. The hero text is the largest paint: about 0.3 s at 390 px with the CPU slowed four times
on a local server. The hero loop comes on top only when the phone nears the screen: 530 KB as WebM, or 800 KB as MP4
where WebM does not play, after a 28 KB poster.

The QR code encodes `https://pocket.angler.network/download`. Regenerate it only if the host changes.
