import type { z } from 'zod'

export type Fetch = typeof fetch

export class UpstreamError extends Error {
  constructor(
    readonly service: string,
    message: string,
    readonly status: number | null = null,
    options?: ErrorOptions,
  ) {
    super(message, options)
    this.name = 'UpstreamError'
  }
}

type FetchJsonOptions<T> = {
  fetchImpl: Fetch
  service: string
  url: URL
  init?: RequestInit
  schema: z.ZodType<T>
  timeoutMs: number
}

export async function fetchJson<T>({
  fetchImpl,
  service,
  url,
  init,
  schema,
  timeoutMs,
}: FetchJsonOptions<T>): Promise<T> {
  let response: Response
  try {
    response = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(timeoutMs) })
  } catch (cause) {
    throw new UpstreamError(service, `${service} is unreachable`, null, { cause })
  }
  if (!response.ok) {
    throw new UpstreamError(service, `${service} responded ${response.status}`, response.status)
  }
  const parsed = schema.safeParse(await response.json().catch(() => null))
  if (!parsed.success) {
    const fields = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ')
    throw new UpstreamError(service, `${service} response failed validation: ${fields}`)
  }
  return parsed.data
}
