import { z } from 'zod'

import type { ParamDoc, RouteDoc } from './route-table'
import { COINGECKO_ATTRIBUTION } from './attribution'

const OPENAPI_VERSION = '3.1.0'
const errorBody = z.object({ error: z.string(), message: z.string().optional(), docs: z.string().optional() })

/** `/stocks/:ticker` as OpenAPI writes it: `/stocks/{ticker}`. */
export function openApiPath(path: string): string {
  return path.replace(/:(\w+)/g, '{$1}')
}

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

function operationOf(route: RouteDoc) {
  const ok =
    route.response instanceof z.ZodType
      ? { 'application/json': { schema: schemaOf(route.response) } }
      : { [route.response.mediaType]: { schema: { type: 'string' } } }
  const failures = Object.fromEntries(
    (route.errors ?? []).map(({ status }) => [
      String(status),
      { description: 'An error.', content: { 'application/json': { schema: schemaOf(errorBody) } } },
    ]),
  )
  return {
    summary: route.summary,
    ...(route.params === undefined ? {} : { parameters: route.params.map(parameterOf) }),
    ...(route.request === undefined
      ? {}
      : { requestBody: { required: true, content: { 'application/json': { schema: schemaOf(route.request) } } } }),
    responses: { '200': { description: 'Success.', content: ok }, ...failures },
  }
}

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
