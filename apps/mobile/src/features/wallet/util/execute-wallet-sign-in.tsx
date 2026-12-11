import type { Account, SignInOutput, SignInPayload, SolanaClusterId } from '@wallet-ui/react-native-kit'

import { signIn as signInConfig } from '@/config'
import { decodeSignInOutput } from '@/features/wallet/util/decode-sign-in-output'
import { createSignInPayload } from '@/features/wallet/util/create-sign-in-payload'
import type { WalletSignInSession } from '@/features/wallet/util/create-sign-in-session'
import { verifySignInOutput } from '@/features/wallet/util/verify-sign-in'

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
  const output = decodeSignInOutput(await signIn(createSignInPayload({ account, cluster, session, statement })))
  await verifySignInOutput({ domain: signInConfig.domain, output, session })

  return output
}
