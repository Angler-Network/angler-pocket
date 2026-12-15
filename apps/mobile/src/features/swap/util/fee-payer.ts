import { getCompiledTransactionMessageDecoder, type Transaction } from '@solana/kit'

import { FeePayerMismatchError } from '../../wallet/util/wallet-error'

/** Throws unless the first account of the message, which pays the fee and signs, is the connected wallet. */
export function assertFeePayer(transaction: Transaction, wallet: string): void {
  const [feePayer] = getCompiledTransactionMessageDecoder().decode(transaction.messageBytes).staticAccounts
  if (feePayer !== wallet) throw new FeePayerMismatchError()
}
