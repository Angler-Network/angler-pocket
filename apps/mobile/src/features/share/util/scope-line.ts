import type { FirstPublicationScope } from '@angler-pocket/shared'

/** What the answer covers, as a line under it: the hours of news that were searched, and the language. */
export function scopeLine({ hours, language }: FirstPublicationScope): string {
  return `Searched the last ${hours} h of news (${language}) for stories about listed stocks.`
}
