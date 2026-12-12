type Sourced = { source_name?: string | null | undefined; url?: string | null | undefined }

// Hosts of channels and social feeds. Their host names a platform, not who wrote the story, and Angler sends no channel title.
const PLATFORM_LABELS: Readonly<Record<string, string>> = {
  't.me': 'Telegram',
  'telegram.me': 'Telegram',
  'x.com': 'X',
  'twitter.com': 'X',
}

/** The publisher of a story: the name Angler gives, else the site of its link ("reuters.com"), else the platform of a channel, else none. */
export function publisherOf({ source_name: name, url }: Sourced): string | null {
  const given = name?.trim()
  if (given) return given
  if (url === null || url === undefined) return null
  const host = new URL(url).hostname.replace(/^www\./, '')
  return PLATFORM_LABELS[host] ?? (host || null)
}
