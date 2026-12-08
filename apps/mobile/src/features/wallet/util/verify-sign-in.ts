import { assertIsSignatureBytes, getPublicKeyFromAddress, getUtf8Decoder, verifySignature } from '@solana/kit'
import type { SignInOutput } from '@wallet-ui/react-native-kit'

import type { WalletSignInSession } from '@/features/wallet/util/create-sign-in-session'

/** Throws unless the wallet really signed our message: valid ed25519 signature, our domain, our nonce, its account. */
export async function verifySignInOutput({
  domain,
  output,
  session,
}: {
  domain: string
  output: SignInOutput
  session: WalletSignInSession
}) {
  const address = output.account.address
  const message = getUtf8Decoder().decode(output.signedMessage)
  const lines = message.split('\n')

  if (lines[0] !== `${domain} wants you to sign in with your Solana account:` || lines[1] !== address) {
    throw new Error('The wallet signed a message for a different domain or account.')
  }
  if (!lines.includes(`Nonce: ${session.nonce}`)) {
    throw new Error('The wallet signed a message with a different nonce.')
  }

  assertIsSignatureBytes(output.signature)
  const publicKey = await getPublicKeyFromAddress(address)
  if (!(await verifySignature(publicKey, output.signature, output.signedMessage))) {
    throw new Error('The signature does not match the signed message.')
  }
}
