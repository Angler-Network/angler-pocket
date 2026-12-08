import { getBase64Encoder, getTransactionDecoder, type Transaction } from '@solana/kit'

/** The unsigned transaction the backend sent, as base64, ready for the wallet to sign. */
export function decodeTransaction(base64: string): Transaction {
  return getTransactionDecoder().decode(getBase64Encoder().encode(base64))
}
