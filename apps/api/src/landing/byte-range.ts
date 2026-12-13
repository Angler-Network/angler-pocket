export type ByteRange = { start: number; end: number }

const SINGLE_RANGE = /^bytes=(\d*)-(\d*)$/

/**
 * The bytes that a `Range` header asks for in a file of `size` bytes, both ends included. Safari plays a video only from a
 * server that answers ranges. Null means the whole file (no header, or a form this server does not serve, such as several
 * ranges); "unsatisfiable" means a range that starts past the end.
 */
export function byteRange(header: string | undefined, size: number): ByteRange | 'unsatisfiable' | null {
  const match = header === undefined ? null : SINGLE_RANGE.exec(header.trim())
  if (match === null) return null
  const [, first = '', last = ''] = match
  if (first === '' && last === '') return null
  if (first === '') {
    const suffix = Number(last)
    return suffix === 0 ? 'unsatisfiable' : { start: Math.max(size - suffix, 0), end: size - 1 }
  }
  const start = Number(first)
  if (start >= size) return 'unsatisfiable'
  const end = last === '' ? size - 1 : Math.min(Number(last), size - 1)
  return end < start ? null : { start, end }
}
