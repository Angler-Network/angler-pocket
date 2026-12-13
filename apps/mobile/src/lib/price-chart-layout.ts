/** A row of the chart in pixels from the top of the canvas: the space a label takes up and down. */
export type Band = { top: number; bottom: number }

export function bandAround(centre: number, height: number): Band {
  return { top: centre - height / 2, bottom: centre + height / 2 }
}

function overlaps(a: Band, b: Band): boolean {
  return a.top < b.bottom && b.top < a.bottom
}

function inside(band: Band, area: Band): boolean {
  return band.top >= area.top && band.bottom <= area.bottom
}

/** The prices of the scale whose label stays clear of the chips on the scale: a chip would cut a label under it in half. */
export function ticksClearOf<Tick extends { y: number }>(ticks: Tick[], chips: Band[], labelHeight: number): Tick[] {
  return ticks.filter((tick) => !chips.some((chip) => overlaps(bandAround(tick.y, labelHeight), chip)))
}

type CloseChipInput = {
  /** The dashed line of the close. */
  lineY: number
  chipHeight: number
  /** The last-price tag, on the same scale. */
  tag: Band
  /** The canvas: a chip may not leave it. */
  canvas: Band
}

/**
 * Where the close price sits on the scale: on its dashed line, or pushed just past the last-price tag when the two would
 * overlap. It moves to the side of the tag the line is on, and to the other side when the canvas ends there. The tag
 * never moves: it is the price now.
 */
export function closeChipBand({ canvas, chipHeight, lineY, tag }: CloseChipInput): Band {
  const centred = bandAround(lineY, chipHeight)
  if (!overlaps(centred, tag)) return centred
  const above = { top: tag.top - chipHeight, bottom: tag.top }
  const below = { top: tag.bottom, bottom: tag.bottom + chipHeight }
  const tagCentre = (tag.top + tag.bottom) / 2
  const [preferred, other] = lineY <= tagCentre ? [above, below] : [below, above]
  return inside(preferred, canvas) ? preferred : other
}
