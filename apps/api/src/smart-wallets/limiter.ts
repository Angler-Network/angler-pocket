/** More RPC calls of the activity feed are waiting than the limit allows: the request is refused, not queued. */
export class RpcBusyError extends Error {
  constructor() {
    super('the activity feed has too many RPC calls waiting')
    this.name = 'RpcBusyError'
  }
}

/** Runs the calls `concurrency` at a time; past `maxPending` calls running or waiting, a new one is refused. */
export function createLimiter(concurrency: number, maxPending: number) {
  let running = 0
  let pending = 0
  const waiting: (() => void)[] = []

  return async function limited<T>(call: () => Promise<T>): Promise<T> {
    if (pending >= maxPending) throw new RpcBusyError()
    pending += 1
    try {
      // A finished call hands its slot to the first waiting one, so `running` never passes `concurrency`.
      if (running >= concurrency) await new Promise<void>((resolve) => waiting.push(resolve))
      else running += 1
      try {
        return await call()
      } finally {
        const next = waiting.shift()
        if (next) next()
        else running -= 1
      }
    } finally {
      pending -= 1
    }
  }
}
