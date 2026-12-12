import { z } from 'zod'

import { COINGECKO_ATTRIBUTION } from './attribution'
import { openApiPath } from './openapi-path'
import type { ParamDoc, RouteDoc } from './route-table'

const OPENAPI_VERSION = '3.1.0'
const errorBody = z.object({ error: z.string(), message: z.string().optional(), docs: z.string().optional() })

const schemaOf = (schema: z.ZodType) =>
  z.toJSONSchema(schema, { target: 'draft-2020-12', unrepresentable: 'any', io: 'output' })

function parameterOf(param: ParamDoc) {
  return {
    name: param.name,
    in: param.in,
    required: param.required,
    description: param.description,
    schema: { type: param.type, ...(param.enum === undefined ? {} : { enum: param.enum }) },
    example: param.example,
  }
}

const RATE_LIMITED = 429
const SERVER_FAILED = 500

function failureOf(description: string) {
  return { description, content: { 'application/json': { schema: schemaOf(errorBody) } } }
}

function responsesOf(route: RouteDoc) {
  const body =
    route.response instanceof z.ZodType
      ? {
          schema: schemaOf(route.response),
          ...(route.responseExample === undefined ? {} : { example: route.responseExample }),
        }
      : { schema: route.response.schema }
  const mediaType = route.response instanceof z.ZodType ? 'application/json' : route.response.mediaType
  const statuses = new Set([...(route.errors ?? []).map(({ status }) => status), SERVER_FAILED])
  if (route.path !== '/health') statuses.add(RATE_LIMITED)
  return {
    '200': { description: 'Success.', content: { [mediaType]: body } },
    ...Object.fromEntries(
      [...statuses]
        .sort()
        .map((status) => [
          String(status),
          failureOf(
            status === RATE_LIMITED
              ? 'Too many requests: wait for the Retry-After header.'
              : status === SERVER_FAILED
                ? 'The API failed. The body has no detail.'
                : 'An error: the `error` field is a code.',
          ),
        ]),
    ),
  }
}

function operationOf(route: RouteDoc) {
  return {
    summary: route.summary,
    ...(route.params === undefined ? {} : { parameters: route.params.map(parameterOf) }),
    ...(route.request === undefined
      ? {}
      : { requestBody: { required: true, content: { 'application/json': { schema: schemaOf(route.request) } } } }),
    responses: responsesOf(route),
  }
}

/** The document without `servers`: the address of the API comes with each request. */
export function buildOpenApi(table: readonly RouteDoc[], version: string | null) {
  const paths: Record<string, Record<string, unknown>> = {}
  for (const route of table) {
    paths[openApiPath(route.path)] = {
      ...paths[openApiPath(route.path)],
      [route.method.toLowerCase()]: operationOf(route),
    }
  }
  return {
    openapi: OPENAPI_VERSION,
    info: {
      title: 'Angler Pocket API',
      version: version ?? 'dev',
      description: `Tokenized stocks on Solana: the move since the exchange closed, the news, the liquidity. ${COINGECKO_ATTRIBUTION}`,
    },
    paths,
  }
}
