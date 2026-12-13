const HOST = /^https?:\/\/(?:www\.)?([^/?#:]+)/i
const MINUTE_END = 16

/** The moment an article was published, in UTC so that it reads the same on every phone: "2026-12-13 14:05 UTC". */
export function formatPublishedUtc(publishedAt: string): string {
  return `${new Date(publishedAt).toISOString().slice(0, MINUTE_END).replace('T', ' ')} UTC`
}

/** The site of an article without "www.", for the link under a story: "reuters.com". Null when the address has no host. */
export function articleHost(url: string): string | null {
  return HOST.exec(url)?.[1]?.toLowerCase() ?? null
}
