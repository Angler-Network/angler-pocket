// Parameters that name the campaign or the click that brought a reader, not the page. Two links that differ only in these
// are the same story.
const TRACKING_PARAMS = new Set([
  'fbclid',
  'gclid',
  'dclid',
  'msclkid',
  'yclid',
  'igshid',
  'mc_cid',
  'mc_eid',
  'ocid',
  'cmpid',
  'guccounter',
  '_ga',
])
const TRACKING_PREFIXES = ['utm_', 'mtm_', 'pk_']

const isTracking = (name: string): boolean => {
  const lower = name.toLowerCase()
  return TRACKING_PARAMS.has(lower) || TRACKING_PREFIXES.some((prefix) => lower.startsWith(prefix))
}

/**
 * The key by which two links to the same page are equal: no scheme (http and https are one page), the host in lower case
 * without `www.` and without a default port, no credentials, no fragment (except a route such as `#/article/5`), no trailing slash, and the query without
 * tracking parameters and in order. The path keeps its case, as a server may tell `/A` from `/a`. Null for a text that is
 * not an http(s) link. The link is only parsed here, never opened.
 */
export function normalizeUrl(link: string): string | null {
  let url: URL
  try {
    url = new URL(link.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  const host = url.hostname.replace(/^www\./, '')
  if (host === '') return null
  const port = url.port === '' ? '' : `:${url.port}`
  const path = url.pathname.replace(/\/+$/, '')
  const params = [...url.searchParams].filter(([name]) => !isTracking(name))
  params.sort(([a, aValue], [b, bValue]) => (a === b ? aValue.localeCompare(bValue) : a.localeCompare(b)))
  const query = params.length === 0 ? '' : `?${new URLSearchParams(params).toString()}`
  // A fragment that is a route (#/article/5, #!/a) names a page of its own; any other fragment is a place in the page.
  const route = /^#[!/]/.test(url.hash) ? url.hash : ''
  return `${host}${port}${path}${query}${route}`
}
