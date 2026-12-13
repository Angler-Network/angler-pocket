/** A row of the chart in pixels from the top of the canvas: the space a label takes up and down. */
export type Band = { top: number; bottom: number }

export function bandAround(centre: number, height: number): Band {
  return { top: centre - height / 2, bottom: centre + height / 2 }
}

function overlaps(a: Band, b: Band): boolean {
  return a.top < b.bottom && b.top < a.bottom
}

function inside(band: Band, plot: Band): boolean {
  return band.top >= plot.top && band.bottom <= plot.bottom
}

/** The prices of the scale whose label stays clear of the last-price tag: the tag would cut a label under it in half. */
export function ticksClearOf<Tick extends { y: number }>(ticks: Tick[], tag: Band, labelHeight: number): Tick[] {
  return ticks.filter((tick) => !overlaps(bandAround(tick.y, labelHeight), tag))
}

type CloseLabelInput = {
  /** The dashed line of the close. */
  lineY: number
  labelHeight: number
  /** Room between the line and the label. */
  gap: number
  /** The last-price tag: the price line ends at its height, at the same right edge as the label. */
  tag: Band
  plot: Band
}

/**
 * Where the label of the dashed close line goes: just above the line, or just below it when the tag (and the end of the
 * price line) or the top of the chart is in the way. A label beside the tag would read as one with it.
 */
export function closeLabelBand({ gap, labelHeight, lineY, plot, tag }: CloseLabelInput): Band {
  const above = { top: lineY - gap - labelHeight, bottom: lineY - gap }
  const below = { top: lineY + gap, bottom: lineY + gap + labelHeight }
  const fitting = [above, below].filter((band) => inside(band, plot))
  return fitting.find((band) => !overlaps(band, tag)) ?? fitting[0] ?? above
}
