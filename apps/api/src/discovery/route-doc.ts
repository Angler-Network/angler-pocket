import type { z } from 'zod'

export type ParamDoc = {
  name: string
  in: 'path' | 'query'
  description: string
  required: boolean
  type: 'string' | 'integer'
  enum?: readonly string[]
  example: string
}

export type RouteDoc = {
  method: 'GET' | 'POST'
  /** The path as Hono registers it: `/stocks/:ticker`. */
  path: string
  /** One line: what the route returns. */
  summary: string
  params?: readonly ParamDoc[]
  /** A route that the app and the wallet use, not a client of the data: the index and the guide for agents leave it out. */
  plumbing?: true
  /** The JSON body of a POST. */
  request?: z.ZodType
  /** The body of a 200 answer: a zod schema for JSON, or a media type with the JSON schema of what is not a plain JSON shape. */
  response: z.ZodType | { mediaType: string; schema: Record<string, unknown> }
  /** A real answer, shown in the OpenAPI document; it must parse with the response schema (a test checks). */
  responseExample?: unknown
  /** The path and query of the curl example in `/llms.txt`; the host comes from the config. */
  example: string
  /** The error codes of the route, with their status. */
  errors?: readonly { status: number; error: string }[]
}
