import { generateKeyPair, getAddressFromPublicKey, getBase64Decoder } from '@solana/kit'
import type { SignInOutput } from '@wallet-ui/react-native-kit'
import { describe, expect, it } from 'vitest'

import { decodeSignInOutput } from './decode-sign-in-output'
import { verifySignInOutput } from './verify-sign-in'

const DOMAIN = 'api.example.com'
const session = { issuedAt: new Date(0), nonce: 'abc123NONCE4567x', requestId: 'req' }

// The protocol library hands wallet-ui base64 text, and wallet-ui turns it into the UTF-8 bytes of that text.
const asWalletUiBytes = (text: string) => new TextEncoder().encode(text)
const base64 = (bytes: Uint8Array) => getBase64Decoder().decode(bytes)
const base64Url = (bytes: Uint8Array) => base64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

async function walletOutput(encodeMessage: (bytes: Uint8Array) => string) {
  const { privateKey, publicKey } = await generateKeyPair()
  const address = await getAddressFromPublicKey(publicKey)
  const message = `${DOMAIN} wants you to sign in with your Solana account:\n${address}\n\nSign in\n\nNonce: ${session.nonce}`
  const messageBytes = new TextEncoder().encode(message)
  const signature = new Uint8Array(await crypto.subtle.sign('Ed25519', privateKey, messageBytes))
  return {
    account: { address },
    signature: asWalletUiBytes(base64(signature)),
    signedMessage: asWalletUiBytes(encodeMessage(messageBytes)),
  } as unknown as SignInOutput
}

describe('decodeSignInOutput', () => {
  it('turns the base64 text of a wallet into bytes that verify', async () => {
    const output = decodeSignInOutput(await walletOutput(base64))
    await expect(verifySignInOutput({ domain: DOMAIN, output, session })).resolves.toBeUndefined()
  })

  it('reads the unpadded base64url message of the protocol fallback', async () => {
    const output = decodeSignInOutput(await walletOutput(base64Url))
    await expect(verifySignInOutput({ domain: DOMAIN, output, session })).resolves.toBeUndefined()
  })

  it('leaves bytes that are already raw alone', async () => {
    const raw = { signature: new Uint8Array(64), signedMessage: new Uint8Array([1, 2, 3]) } as unknown as SignInOutput
    expect(decodeSignInOutput(raw)).toBe(raw)
  })
})
