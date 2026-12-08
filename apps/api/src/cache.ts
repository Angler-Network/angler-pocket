export class TtlCache<V> {
  private readonly entries = new Map<string, { value: V; expiresAt: number }>()
  private readonly inflight = new Map<string, Promise<V>>()
  private nextSweepAt = 0

  constructor(
    private readonly ttlMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  get(key: string): V | undefined {
    const entry = this.entries.get(key)
    if (!entry) return undefined
    if (entry.expiresAt <= this.now()) {
      this.entries.delete(key)
      return undefined
    }
    return entry.value
  }

  set(key: string, value: V): void {
    const now = this.now()
    if (now >= this.nextSweepAt) {
      for (const [k, entry] of this.entries) if (entry.expiresAt <= now) this.entries.delete(k)
      this.nextSweepAt = now + this.ttlMs
    }
    this.entries.set(key, { value, expiresAt: now + this.ttlMs })
  }

  /** Cached value, else the load already running for this key, else a new load. A rejected load is not cached. */
  load(key: string, loader: () => Promise<V>, cacheIf: (value: V) => boolean = () => true): Promise<V> {
    const cached = this.get(key)
    if (cached !== undefined) return Promise.resolve(cached)
    const running = this.inflight.get(key)
    if (running) return running
    const promise = loader()
      .then((value) => {
        if (cacheIf(value)) this.set(key, value)
        return value
      })
      .finally(() => this.inflight.delete(key))
    this.inflight.set(key, promise)
    return promise
  }
}
