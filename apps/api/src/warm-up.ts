/**
 * The routes that read the most upstreams on their first call: the board (every stock of the map) and the After Hours
 * feed that the alerts and the stock screens also read. Built once at start, the first client after a deploy gets a
 * kept answer instead of waiting for the build (which took over 10 s on 13 December 2026, long enough for the proxy in
 * front of the API to answer 502).
 */
const WARM_UP_PATHS = [
  '/after-hours/board',
  '/after-hours',
  // The first ask starts the read of the news archive that a shared link is looked up in (about 10 s); the answer is `unavailable` until it is done.
  `/news/first-publication?url=${encodeURIComponent('https://warm-up.invalid/')}`,
] as const

type Requester = { request: (path: string) => Response | Promise<Response> }

/** Asks each path once, one after the other, and logs how long each took. A failure is logged, never thrown. */
export async function warmUp(app: Requester, paths: readonly string[] = WARM_UP_PATHS): Promise<void> {
  for (const path of paths) {
    const startedAt = Date.now()
    try {
      const response = await app.request(path)
      console.log(`warm-up ${path}: ${response.status} in ${Date.now() - startedAt} ms`)
    } catch (error) {
      console.warn(`warm-up ${path} failed: ${error instanceof Error ? error.message : 'unknown error'}`)
    }
  }
}
