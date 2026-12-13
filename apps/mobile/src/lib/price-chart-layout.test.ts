import { describe, expect, it } from 'vitest'

import { bandAround, closeLabelBand, ticksClearOf } from './price-chart-layout'

const plot = { top: 0, bottom: 200 }
const labelHeight = 16
const gap = 2

describe('closeLabelBand', () => {
  it('puts the close label above the dashed line when the last price is far away', () => {
    const band = closeLabelBand({ gap, labelHeight, lineY: 100, plot, tag: bandAround(170, 20) })
    expect(band).toEqual({ top: 82, bottom: 98 })
  })

  // After a small move the tag sits just above the close line: a label above would touch it and read as one with it.
  it('moves the close label under the line when the last-price tag is just above it', () => {
    const tag = bandAround(92, 20)
    const band = closeLabelBand({ gap, labelHeight, lineY: 100, plot, tag })
    expect(band).toEqual({ top: 102, bottom: 118 })
    expect(band.top >= tag.bottom || band.bottom <= tag.top).toBe(true)
  })

  it('keeps the label above when the tag is just under the line', () => {
    const band = closeLabelBand({ gap, labelHeight, lineY: 100, plot, tag: bandAround(108, 20) })
    expect(band).toEqual({ top: 82, bottom: 98 })
  })

  it('goes under the line when the line runs along the top of the chart', () => {
    const band = closeLabelBand({ gap, labelHeight, lineY: 10, plot, tag: bandAround(150, 20) })
    expect(band).toEqual({ top: 12, bottom: 28 })
  })
})

describe('ticksClearOf', () => {
  it('drops the scale labels the tag would cover and keeps the rest', () => {
    const ticks = [{ y: 40 }, { y: 80 }, { y: 120 }, { y: 160 }]
    expect(ticksClearOf(ticks, bandAround(88, 20), 14)).toEqual([{ y: 40 }, { y: 120 }, { y: 160 }])
  })
})
