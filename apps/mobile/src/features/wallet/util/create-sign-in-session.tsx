import { randomUUID } from 'react-native-quick-crypto'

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

function createNonce(length = 16) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)

  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('')
}
