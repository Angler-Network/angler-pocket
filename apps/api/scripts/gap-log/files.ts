import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'

import type { z } from 'zod'

import { formatLine, parseLines, type EstimateRecord, type GradeRecord } from '../../src/gap/log'

/** Every file of the log is only ever appended to: there is no function here that rewrites or removes a line. */
export function readRecords<T>(dir: string, path: string, schema: z.ZodType<T>): T[] {
  const file = join(dir, path)
  return existsSync(file) ? parseLines(readFileSync(file, 'utf8'), schema).records : []
}

export function listFiles(dir: string, folder: string): string[] {
  const full = join(dir, folder)
  return existsSync(full)
    ? readdirSync(full)
        .filter((name) => name.endsWith('.jsonl'))
        .map((name) => `${folder}/${name}`)
    : []
}

export function appendRecord(dir: string, path: string, record: EstimateRecord | GradeRecord): void {
  const file = join(dir, path)
  mkdirSync(dirname(file), { recursive: true })
  appendFileSync(file, formatLine(record))
}
