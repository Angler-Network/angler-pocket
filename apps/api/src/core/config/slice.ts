import { z } from 'zod'

/**
 * One feature's part of the environment: its variables with their defaults, and the part of the config they make.
 * `toConfig` reads only the variables of its own `shape`.
 */
export function slice<Shape extends z.ZodRawShape, Part>(
  shape: Shape,
  toConfig: (env: z.output<z.ZodObject<Shape>>) => Part,
) {
  return { shape, toConfig }
}

const MAX_IMPORTANCE = 100

/** An Angler importance score: 0 to 100. */
export const importanceScore = z.coerce.number().int().min(0).max(MAX_IMPORTANCE)

export const blankToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value

export const csv = (value: string): string[] =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '')

export const optionalSecret = z.preprocess(blankToUndefined, z.string().trim().optional())
