import { getBase64Encoder, getUtf8Decoder } from '@solana/kit'
import type { SignInOutput } from '@wallet-ui/react-native-kit'

const ED25519_SIGNATURE_BYTES = 64
const BASE64_BLOCK = 4

function decodeBase64Bytes(textBytes: Uint8Array): Uint8Array {
  const base64 = getUtf8Decoder()
    .decode(textBytes)
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(textBytes.length / BASE64_BLOCK) * BASE64_BLOCK, '=')
  return new Uint8Array(getBase64Encoder().encode(base64))
}

/**
 * The wallet answers a sign-in with base64 text (base64url without padding for a message the protocol library builds
 * itself, as it does for a wallet with no native sign-in, such as the Fake Wallet). wallet-ui 4.4 UTF-8 encodes that
 * text instead of decoding it. A real signature is 64 bytes and its base64 text is longer: only then are the bytes
 * decoded back.
 */
export function decodeSignInOutput(output: SignInOutput): SignInOutput {
  if (output.signature.length === ED25519_SIGNATURE_BYTES) return output

  return {
    ...output,
    signature: decodeBase64Bytes(output.signature),
    signedMessage: decodeBase64Bytes(output.signedMessage),
  }
}
