import type { Config } from '../core/config'
import { escapeHtml } from './sections'

type Embeds = Config['landing']['embeds']

// A YouTube video id: eleven letters, digits, "-" or "_". A Vimeo id is a number.
const YOUTUBE_ID = /^[\w-]{11}$/
const VIMEO_ID = /^\d+$/

function youtubeId(url: URL): string | null {
  const host = url.hostname.replace(/^(www|m)\./, '')
  const id =
    host === 'youtube.com' && url.pathname === '/watch'
      ? url.searchParams.get('v')
      : host === 'youtu.be'
        ? url.pathname.slice(1)
        : null
  return id !== null && YOUTUBE_ID.test(id) ? id : null
}

function vimeoId(url: URL): string | null {
  const id = url.hostname.replace(/^www\./, '') === 'vimeo.com' ? url.pathname.slice(1) : null
  return id !== null && VIMEO_ID.test(id) ? id : null
}

/**
 * The embed URL of a page to watch a video: a YouTube watch or youtu.be link, or a Vimeo link. Null for any other page:
 * a watch page cannot be put in a frame.
 */
export function embedUrl(watchUrl: string, embeds: Embeds): string | null {
  const url = URL.canParse(watchUrl) ? new URL(watchUrl) : null
  if (url === null) return null
  const youtube = youtubeId(url)
  if (youtube !== null) return `${embeds.youtube}${youtube}`
  const vimeo = vimeoId(url)
  return vimeo === null ? null : `${embeds.vimeo}${vimeo}`
}

/** The player of the demo, or, for a host that cannot be embedded, a card of the same 16:9 shape that links to it. */
function player(watchUrl: string, embeds: Embeds): string {
  const embed = embedUrl(watchUrl, embeds)
  if (embed === null)
    return (
      `<a class="demo-frame demo-link" href="${escapeHtml(watchUrl)}">` +
      `<span class="demo-play" aria-hidden="true"></span><span>Watch the demo</span></a>`
    )
  return (
    `<div class="demo-frame"><iframe src="${escapeHtml(embed)}" title="Angler Pocket demo video" loading="lazy" ` +
    `allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`
  )
}

/** The "Watch the demo" section: empty until the page to watch the demo video is set. */
export function demoSectionHtml(watchUrl: string | undefined, embeds: Embeds): string {
  if (watchUrl === undefined) return ''
  return (
    `<section class="section" id="demo" data-reveal-group><div class="wrap">` +
    `<p class="sec-label"><span class="sec-num">03</span>Demo</p><div class="sec-head">` +
    `<h2 class="sec-title">Watch the demo.</h2>` +
    `<p class="sec-lede reveal">The whole app on a phone: the alert, the quote, the wallet and the board after hours.</p>` +
    `</div><div class="reveal">${player(watchUrl, embeds)}</div></div></section>`
  )
}
