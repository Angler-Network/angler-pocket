/**
 * One value that is built from an upstream and kept for `ttlMs`. When it is older, the last good value is served while
 * a new one is built; a failed build keeps the last good value and the next try comes after the same time, so a down
 * upstream is not hammered. Only the very first build can fail a caller, as there is nothing to serve then.
 */
export function createRefreshing<T>({
  label,
  ttlMs,
  degraded,
  build,
  now = Date.now,
}: {
  label: string
  ttlMs: number
  /** A value that lacks some of its data is kept for this time only, so it is built again soon. */
  degraded?: { when: (value: T) => boolean; ttlMs: number }
  build: () => Promise<T>
  now?: () => number
}) {
  let current: { value: T; builtAt: Date } | undefined
  let expiresAt = 0
  let loading: Promise<T> | undefined

  function refresh(): Promise<T> {
    loading ??= build()
      .then((value) => {
        current = { value, builtAt: new Date(now()) }
        expiresAt = now() + (degraded?.when(value) ? degraded.ttlMs : ttlMs)
        return value
      })
      .catch((error: unknown) => {
        if (current === undefined) throw error
        expiresAt = now() + ttlMs
        console.warn(`${label} refresh failed, serving the one of ${current.builtAt.toISOString()}:`, error)
        return current.value
      })
      .finally(() => {
        loading = undefined
      })
    return loading
  }

  return {
    get(): Promise<T> {
      if (current === undefined) return refresh()
      if (now() >= expiresAt) void refresh()
      return Promise.resolve(current.value)
    },
    /** Never a value older than `ttlMs`: an expired one waits for the new build (the last good value if that fails). */
    fresh(): Promise<T> {
      if (current !== undefined && now() < expiresAt) return Promise.resolve(current.value)
      return refresh()
    },
  }
}
