import type { Account, SignInOutput, SignInPayload, SolanaClusterId } from '@wallet-ui/react-native-kit'

import { signIn as signInConfig } from '@/config'
import { decodeSignInOutput } from '@/features/wallet/util/decode-sign-in-output'
import { createSignInPayload } from '@/features/wallet/util/create-sign-in-payload'
import type { WalletSignInSession } from '@/features/wallet/util/create-sign-in-session'
import { verifySignInOutput } from '@/features/wallet/util/verify-sign-in'

/** The answer of the wallet, decoded, once it is proven to be a signature of ours: domain, account, nonce and signature. */
export async function verifyWalletSignIn(output: SignInOutput, session: WalletSignInSession) {
  const decoded = decodeSignInOutput(output)
  await verifySignInOutput({ domain: signInConfig.domain, output: decoded, session })

  return decoded
}

export async function executeWalletSignIn({
  account,
  cluster,
  session,
  signIn,
  statement,
}: {
  account?: Account | undefined
  cluster: SolanaClusterId
  session: WalletSignInSession
  signIn: (signInPayload: SignInPayload) => Promise<SignInOutput>
  statement: string
}) {
  return verifyWalletSignIn(await signIn(createSignInPayload({ account, cluster, session, statement })), session)
}
