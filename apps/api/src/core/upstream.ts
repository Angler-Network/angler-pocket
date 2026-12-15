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

/** The error for a body that broke its schema; `subject` is the start of the message, e.g. `jupiter response`. */
export function invalidResponse(service: string, subject: string, error: z.ZodError): UpstreamError {
  const fields = error.issues.map((issue) => issue.path.join('.')).join(', ')
  return new UpstreamError(service, `${subject} failed validation: ${fields}`)
}

type FetchJsonOptions<T> = {
  fetchImpl: Fetch
  service: string
  url: URL
  init?: RequestInit
  schema: z.ZodType<T>
  timeoutMs: number
  /** Builds the error for a status that is not 2xx; the default says only the status. */
  httpError?: (response: Response) => Promise<Error>
}

export async function fetchJson<T>({
  fetchImpl,
  service,
  url,
  init,
  schema,
  timeoutMs,
  httpError,
}: FetchJsonOptions<T>): Promise<T> {
  let response: Response
  try {
    response = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(timeoutMs) })
  } catch (cause) {
    throw new UpstreamError(service, `${service} is unreachable`, null, { cause })
  }
  if (!response.ok) {
    throw httpError
      ? await httpError(response)
      : new UpstreamError(service, `${service} responded ${response.status}`, response.status)
  }
  const parsed = schema.safeParse(await response.json().catch(() => null))
  if (!parsed.success) throw invalidResponse(service, `${service} response`, parsed.error)
  return parsed.data
}
