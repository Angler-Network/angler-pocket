import { describe, expect, it } from 'vitest'

import { bandAround, closeChipBand, ticksClearOf } from './price-chart-layout'

const canvas = { top: 0, bottom: 200 }
const chipHeight = 20

describe('closeChipBand', () => {
  it('puts the close chip on its dashed line when the last price is far away', () => {
    expect(closeChipBand({ canvas, chipHeight, lineY: 100, tag: bandAround(160, 20) })).toEqual({
      top: 90,
      bottom: 110,
    })
  })

  // After a small move the two chips would sit on top of each other: the close chip moves, the tag stays at the price now.
  it('pushes the close chip just under the tag when the close is a little lower', () => {
    const tag = bandAround(92, 20)
    const band = closeChipBand({ canvas, chipHeight, lineY: 100, tag })
    expect(band).toEqual({ top: 102, bottom: 122 })
    expect(band.top >= tag.bottom || band.bottom <= tag.top).toBe(true)
  })

  it('pushes the close chip just over the tag when the close is a little higher', () => {
    expect(closeChipBand({ canvas, chipHeight, lineY: 100, tag: bandAround(108, 20) })).toEqual({ top: 78, bottom: 98 })
  })

  it('goes to the other side of the tag when the canvas ends', () => {
    expect(closeChipBand({ canvas, chipHeight, lineY: 12, tag: bandAround(16, 20) })).toEqual({ top: 26, bottom: 46 })
  })
})

describe('ticksClearOf', () => {
  it('drops the scale labels a chip would cover and keeps the rest', () => {
    const ticks = [{ y: 40 }, { y: 80 }, { y: 120 }, { y: 160 }]
    const chips = [bandAround(88, 20), bandAround(158, 20)]
    expect(ticksClearOf(ticks, chips, 14)).toEqual([{ y: 40 }, { y: 120 }])
  })
})
