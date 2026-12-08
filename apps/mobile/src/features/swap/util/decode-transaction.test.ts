import { getBase64Decoder } from '@solana/kit'
import { describe, expect, it } from 'vitest'

import { decodeTransaction } from './decode-transaction'

const ACCOUNT_BYTES = 32
const SIGNATURE_BYTES = 64

// A legacy transaction with one account (the fee payer), a blockhash and no instruction, and one empty signature slot:
// the shape of what the backend sends before the wallet signs.
function unsignedTransaction(): { base64: string; message: Uint8Array } {
  const message = Uint8Array.from([
    ...[1, 0, 0],
    1,
    ...new Uint8Array(ACCOUNT_BYTES).fill(7),
    ...new Uint8Array(ACCOUNT_BYTES).fill(9),
    0,
  ])
  const wire = Uint8Array.from([1, ...new Uint8Array(SIGNATURE_BYTES), ...message])
  return { base64: getBase64Decoder().decode(wire), message }
}

describe('decodeTransaction', () => {
  it('keeps the message the backend built and leaves the signature of the fee payer empty', () => {
    const { base64, message } = unsignedTransaction()
    const transaction = decodeTransaction(base64)
    expect(new Uint8Array(transaction.messageBytes)).toEqual(message)
    expect(Object.values(transaction.signatures)).toEqual([null])
  })
})
