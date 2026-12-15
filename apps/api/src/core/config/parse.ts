import type { z } from 'zod'

/** Parses the environment against a schema; a failure names the variables, never their values. */
export function parseEnv<Output>(schema: z.ZodType<Output>, env: Record<string, string | undefined>): Output {
  const parsed = schema.safeParse(env)
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map((issue) => issue.path.join('.')))].join(', ')
    throw new Error(`invalid environment: ${fields}`)
  }
  return parsed.data
}
