import type { Account, SignInPayload, SolanaClusterId } from '@wallet-ui/react-native-kit'

import { identity, signIn } from '@/config'
import type { WalletSignInSession } from '@/features/wallet/util/create-sign-in-session'

export function createSignInPayload({
  account,
  cluster,
  session,
  statement,
}: {
  /** The wallet to sign in, when it is known; without it the wallet asks which account signs. */
  account?: Account | undefined
  cluster: SolanaClusterId
  session: WalletSignInSession
  statement: string
}): SignInPayload {
  const issuedAt = session.issuedAt.toISOString()

  return {
    ...(account ? { address: account.address.toString() } : {}),
    chainId: cluster,
    domain: signIn.domain,
    expirationTime: new Date(session.issuedAt.getTime() + signIn.expirySeconds * 1000).toISOString(),
    issuedAt,
    nonce: session.nonce,
    notBefore: issuedAt,
    requestId: session.requestId,
    resources: [createAppResource(signIn.resourcePath)],
    statement,
    uri: identity.uri,
    version: '1',
  }
}

function createAppResource(path: string) {
  return `${identity.uri}${path}`
}
