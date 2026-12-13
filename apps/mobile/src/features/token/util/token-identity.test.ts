import { describe, expect, it } from 'vitest'

import { tokenIdentity } from './token-identity'

const NVDAX = 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh'
const JUP = 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN'
const nvdaStock = {
  ticker: 'NVDA',
  token: { mint: NVDAX, symbol: 'nvdax', name: 'NVIDIA xStock' },
}

describe('tokenIdentity', () => {
  it('writes a stock the way the stock screen does, whatever case the portfolio uses', () => {
    expect(tokenIdentity(NVDAX, { symbol: 'NVDAX', name: 'NVIDIA xStock' }, [nvdaStock])).toEqual({
      symbol: 'NVDAx',
      name: 'NVIDIA xStock',
    })
  })

  it('names a stock opened from a link, with no holding', () => {
    expect(tokenIdentity(NVDAX, undefined, [nvdaStock]).symbol).toBe('NVDAx')
  })

  it('takes the holding for any other token, and has nothing for a token that no data names', () => {
    expect(tokenIdentity(JUP, { symbol: 'JUP', name: 'Jupiter' }, [nvdaStock])).toEqual({
      symbol: 'JUP',
      name: 'Jupiter',
    })
    expect(tokenIdentity(JUP, undefined, [nvdaStock])).toEqual({ symbol: null, name: null })
  })
})
