import { getBase64Decoder } from '@solana/kit'
import type { Account, SignInOutput, SignInPayload } from '@wallet-ui/react-native-kit'
import { Button } from 'heroui-native/button'
import { useState } from 'react'
import { View } from 'react-native'

import { Card } from '@/components/card'
import { Text } from '@/components/text'
import { app } from '@/config'
import { classifyWalletError } from '@/features/swap/util/wallet-error'
import { appCluster } from '@/features/wallet/data-access/app-cluster'
import { useWalletSignIn } from '@/features/wallet/data-access/use-wallet-sign-in'
import { WalletUiStatusAlert } from '@/features/wallet/ui/wallet-ui-status-alert'
import { ellipsify } from '@/features/wallet/util/ellipsify'
import { formatError } from '@/features/wallet/util/format-error'

type SignInStatus = { description: string; status: 'danger' | 'success'; title: string }

const SIGN_IN_STATEMENT = `Sign in to ${app.name}`

export function WalletFeatureSignIn({
  account,
  signIn,
}: {
  account: Account
  signIn: (signInPayload: SignInPayload) => Promise<SignInOutput>
}) {
  const [status, setStatus] = useState<SignInStatus | null>(null)
  const { isPending, mutateAsync } = useWalletSignIn({ account, cluster: appCluster.id, signIn })

  async function handleSignIn() {
    setStatus(null)
    try {
      const result = await mutateAsync(SIGN_IN_STATEMENT)
      setStatus({
        description: `${ellipsify(result.account.address.toString())} signed. Signature ${ellipsify(getBase64Decoder().decode(result.signature))}`,
        status: 'success',
        title: 'Signed in',
      })
    } catch (error) {
      if (classifyWalletError(error) === 'cancelled') return
      setStatus({ description: formatError(error), status: 'danger', title: 'Sign-in failed' })
    }
  }

  return (
    <Card className="gap-3 p-4">
      <View className="gap-1">
        <Text className="text-lg" weight="semibold">
          Sign-In with Solana
        </Text>
        <Text className="text-sm leading-5 text-app-muted">
          Prove you own this wallet. The wallet asks you to approve a message. Nothing is sent on chain.
        </Text>
      </View>
      {status ? <WalletUiStatusAlert {...status} /> : null}
      <Button isDisabled={isPending} onPress={() => void handleSignIn()} variant="outline">
        {isPending ? 'Waiting for wallet...' : 'Sign in'}
      </Button>
    </Card>
  )
}
