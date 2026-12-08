import { generateKeyPair, getAddressFromPublicKey } from '@solana/kit'
import type { SignInOutput } from '@wallet-ui/react-native-kit'
import { describe, expect, it } from 'vitest'

import { verifySignInOutput } from './verify-sign-in'

const DOMAIN = 'api.example.com'
const session = { issuedAt: new Date(0), nonce: 'abc123NONCE4567x', requestId: 'req' }

async function signedOutput(message: string): Promise<SignInOutput> {
  const { privateKey, publicKey } = await generateKeyPair()
  const address = await getAddressFromPublicKey(publicKey)
  const signedMessage = new TextEncoder().encode(message)
  const signature = new Uint8Array(await crypto.subtle.sign('Ed25519', privateKey, signedMessage))
  return { account: { address, addressBase64: '' }, signature, signedMessage } as unknown as SignInOutput
}

function siwsMessage(address: string, domain = DOMAIN, nonce = session.nonce) {
  return `${domain} wants you to sign in with your Solana account:\n${address}\n\nSign in\n\nVersion: 1\nNonce: ${nonce}`
}

async function outputFor(domain?: string, nonce?: string) {
  const { privateKey, publicKey } = await generateKeyPair()
  const address = await getAddressFromPublicKey(publicKey)
  const signedMessage = new TextEncoder().encode(siwsMessage(address, domain, nonce))
  const signature = new Uint8Array(await crypto.subtle.sign('Ed25519', privateKey, signedMessage))
  return { account: { address }, signature, signedMessage } as unknown as SignInOutput
}

describe('verifySignInOutput', () => {
  it('accepts a signed message with our domain and nonce', async () => {
    await expect(verifySignInOutput({ domain: DOMAIN, output: await outputFor(), session })).resolves.toBeUndefined()
  })

  it('rejects another domain', async () => {
    await expect(
      verifySignInOutput({ domain: DOMAIN, output: await outputFor('evil.example'), session }),
    ).rejects.toThrow(/domain/)
  })

  it('rejects another nonce', async () => {
    await expect(
      verifySignInOutput({ domain: DOMAIN, output: await outputFor(DOMAIN, 'other'), session }),
    ).rejects.toThrow(/nonce/)
  })

  it('rejects a signature made over other bytes', async () => {
    const output = await outputFor()
    const other = await signedOutput('unrelated')
    await expect(
      verifySignInOutput({ domain: DOMAIN, output: { ...output, signature: other.signature }, session }),
    ).rejects.toThrow(/signature/)
  })
})
