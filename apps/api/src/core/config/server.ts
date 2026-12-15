import { z } from 'zod'

import { slice } from './slice'

const MAX_PORT = 65_535

export const server = slice(
  {
    PORT: z
      .string()
      .regex(/^\d+$/, 'decimal digits only')
      .transform(Number)
      .pipe(z.number().int().min(1).max(MAX_PORT)),
    // The address that the API is reached at, for the examples of /llms.txt and the servers of /openapi.json. Unset, they
    // use the address of the request.
    PUBLIC_API_URL: z.preprocess((value) => (value === '' ? undefined : value), z.httpUrl().optional()),
    // Set by the image build (the commit it was built from); /health reports it so a deploy can be checked.
    GIT_COMMIT: z.preprocess((value) => (value === '' ? undefined : value), z.string().trim().min(1).optional()),
  },
  (e) => ({
    port: e.PORT,
    /** The address that clients reach the API at, without a trailing slash; undefined when the request tells it. */
    publicUrl: e.PUBLIC_API_URL?.replace(/\/+$/, ''),
    /** The commit the running image was built from, or null outside an image. */
    commit: e.GIT_COMMIT ?? null,
  }),
)
