// A round step is one of these times a power of ten, tried from the widest down.
const STEP_FACTORS = [5, 2.5, 2, 1] as const
// 2.5 needs one decimal more than the power of ten it multiplies.
const HALF_STEP_FACTOR = 2.5
const MIN_TICKS = 3
const MAX_TICKS = 5
const BASE = 10

export type PriceTicks = {
  /** Round prices inside the range, lowest first. */
  values: number[]
  /** The decimals that show the step, the same for every value: 127.5, 130.0, 132.5. */
  decimals: number
}

function ticksAt(low: number, high: number, step: number, decimals: number): number[] {
  const values: number[] = []
  for (let index = Math.ceil(low / step); index <= Math.floor(high / step); index++) {
    // toFixed drops the float noise of the product: 0.1 * 3 is 0.30000000000000004.
    values.push(Number((index * step).toFixed(decimals)))
  }
  return values
}

/**
 * Three to five round prices inside [low, high] for the scale at the right of a chart, on the widest step that gives at
 * least three. Steps are 1, 2, 2.5 and 5 times a power of ten. An empty or flat range has no ticks.
 */
export function priceTicks(low: number, high: number): PriceTicks {
  const span = high - low
  if (!Number.isFinite(span) || span <= 0) return { values: [], decimals: 0 }
  const widest = Math.floor(Math.log10(span))
  // One power of ten below the span the step 1 gives ten ticks or more, so the search ends there.
  for (const exponent of [widest, widest - 1]) {
    for (const factor of STEP_FACTORS) {
      const decimals = Math.max(0, -exponent) + (factor === HALF_STEP_FACTOR ? 1 : 0)
      const values = ticksAt(low, high, factor * BASE ** exponent, decimals)
      if (values.length < MIN_TICKS) continue
      return { values: values.length > MAX_TICKS ? values.filter((_, index) => index % 2 === 0) : values, decimals }
    }
  }
  return { values: [], decimals: 0 }
}

/** A price of the scale: grouped, with the decimals of the step and no currency sign, which the last-price tag carries. */
export function formatTick(value: number, decimals: number): string {
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(
    value,
  )
}
