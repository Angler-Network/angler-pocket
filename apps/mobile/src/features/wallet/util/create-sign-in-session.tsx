import { randomUUID } from 'react-native-quick-crypto'

import { signIn } from '@/config'

export type WalletSignInSession = {
  issuedAt: Date
  nonce: string
  requestId: string
}

export function createSignInSession(): WalletSignInSession {
  return {
    issuedAt: new Date(),
    nonce: createNonce(),
    requestId: createRequestId(),
  }
}

function createRequestId() {
  return randomUUID()
}

function createNonce() {
  const { nonceAlphabet: alphabet, nonceLength } = signIn
  const bytes = new Uint8Array(nonceLength)
  crypto.getRandomValues(bytes)

  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('')
}
