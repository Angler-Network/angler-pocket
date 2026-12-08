export class TtlCache<V> {
  private readonly entries = new Map<string, { value: V; expiresAt: number }>()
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
}
