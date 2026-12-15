import type { Account, SignInOutput, SignInPayload } from '@wallet-ui/react-native-kit'
import { Button } from '@/components/ui/button'
import { useState } from 'react'
import { View } from 'react-native'

import { Card, CardHeader } from '@/components/ui/data/card'
import { Text } from '@/components/ui/text'
import { signIn as signInConfig } from '@/config'
import { classifyWalletError } from '@/features/wallet/util/wallet-error'
import { appCluster } from '@/features/wallet/data-access/app-cluster'
import { useSignedIn } from '@/features/wallet/data-access/use-signed-in'
import { useWalletSignIn } from '@/features/wallet/data-access/use-wallet-sign-in'
import { WalletUiStatusAlert } from '@/features/wallet/ui/wallet-ui-status-alert'
import { shortAddress } from '@/lib/format/short-address'
import { formatError } from '@/features/wallet/util/format-error'

export function WalletFeatureSignIn({
  account,
  signIn,
}: {
  account: Account
  signIn: (signInPayload: SignInPayload) => Promise<SignInOutput>
}) {
  const [failure, setFailure] = useState<string | null>(null)
  const { markSignedIn, signedIn } = useSignedIn()
  const { isPending, mutateAsync } = useWalletSignIn({ account, cluster: appCluster.id, signIn })

  async function handleSignIn() {
    setFailure(null)
    try {
      const result = await mutateAsync(signInConfig.statement)
      await markSignedIn(result.account.address.toString())
    } catch (error) {
      if (classifyWalletError(error) === 'cancelled') return
      setFailure(formatError(error))
    }
  }

  return (
    <Card>
      <CardHeader title="Sign-In with Solana" />
      <View className="gap-3 px-4 py-3">
        <Text className="text-label text-app-muted">
          Prove you own this wallet. The wallet asks you to approve a message. Nothing is sent on chain.
        </Text>
        {signedIn ? (
          <WalletUiStatusAlert
            description={`${shortAddress(account.address.toString())} signed in.`}
            status="success"
            testID="sign-in-status"
            title="Signed in"
          />
        ) : (
          <>
            {failure === null ? null : (
              <WalletUiStatusAlert description={failure} status="danger" title="Sign-in failed" />
            )}
            <Button isDisabled={isPending} onPress={() => void handleSignIn()} variant="outline">
              {isPending ? 'Waiting for wallet...' : 'Sign in'}
            </Button>
          </>
        )}
      </View>
    </Card>
  )
}
