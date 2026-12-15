import { getAddressDecoder, getBase64Decoder } from '@solana/kit'
import { describe, expect, it } from 'vitest'

import { assertFeePayer } from './fee-payer'
import { decodeTransaction } from './decode-transaction'
import { FeePayerMismatchError } from '../../wallet/util/wallet-error'

const ACCOUNT_BYTES = 32
const SIGNATURE_BYTES = 64

const feePayerBytes = new Uint8Array(ACCOUNT_BYTES).fill(7)
const feePayer = getAddressDecoder().decode(feePayerBytes)
const other = getAddressDecoder().decode(new Uint8Array(ACCOUNT_BYTES).fill(8))

// The unsigned shape of what the backend sends: one signer (the fee payer), a blockhash, no instruction.
function transactionOf(payerBytes: Uint8Array) {
  const message = Uint8Array.from([...[1, 0, 0], 1, ...payerBytes, ...new Uint8Array(ACCOUNT_BYTES).fill(9), 0])
  const wire = Uint8Array.from([1, ...new Uint8Array(SIGNATURE_BYTES), ...message])
  return decodeTransaction(getBase64Decoder().decode(wire))
}

describe('assertFeePayer', () => {
  it('accepts a transaction whose fee payer is the connected wallet', () => {
    expect(() => assertFeePayer(transactionOf(feePayerBytes), feePayer)).not.toThrow()
  })

  it('refuses a transaction that another wallet would sign', () => {
    expect(() => assertFeePayer(transactionOf(feePayerBytes), other)).toThrow(FeePayerMismatchError)
  })
})
