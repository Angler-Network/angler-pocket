import { solanaAddressSchema } from '@angler-pocket/shared'
import { useLocalSearchParams, useRouter } from 'expo-router'

import { CoingeckoAttribution } from '@/components/brand/coingecko-attribution'
import { ListCard } from '@/components/ui/data/list-card'
import { StateFrame } from '@/components/ui/feedback/state-frame'
import { NEWS_CLOCK_MS } from '@/config'
import { ApiUiPending } from '@/components/api/api-ui-pending'
import { useNow } from '@/platform/shell/use-now'
import { ShellUiPage } from '@/components/shell/shell-ui-page'

import { useSmartWallets } from '../../features/smart-wallets/data-access/use-smart-wallets'
import { SmartWalletsUiLimits } from '../../features/smart-wallets/ui/smart-wallets-ui-limits'
import { SmartWalletsUiNoteRow } from '../../features/smart-wallets/ui/smart-wallets-ui-note-row'
import { SmartWalletsUiSummary } from '../../features/smart-wallets/ui/smart-wallets-ui-summary'
import { newestFirst } from '../../features/smart-wallets/util/wallet-list'

/** One wallet with the notes behind its counts. A tap on a note opens the token. */
export function SmartWalletsFeatureDetail() {
  const params = useLocalSearchParams<{ wallet?: string }>()
  const address = solanaAddressSchema.safeParse(params.wallet)
  const router = useRouter()
  const { error, refetch, wallets } = useSmartWallets()
  const now = useNow(NEWS_CLOCK_MS)
  const wallet = address.success ? wallets?.find((entry) => entry.wallet === address.data) : undefined

  if (!address.success || (wallets !== undefined && wallet === undefined)) {
    return (
      <ShellUiPage>
        <StateFrame
          description="This wallet is not on the list of wallets with notes."
          icon="alert-circle-outline"
          title="Unknown wallet"
        />
      </ShellUiPage>
    )
  }
  if (wallet === undefined) {
    return (
      <ShellUiPage>
        <ApiUiPending error={error} label="Loading wallet" onRetry={refetch} subject="Wallet" />
      </ShellUiPage>
    )
  }

  const notes = newestFirst(wallet.notes)
  return (
    <ShellUiPage>
      <SmartWalletsUiSummary now={now} wallet={wallet} />
      <SmartWalletsUiLimits />
      {notes.length === 0 ? (
        <StateFrame description="This wallet has no note yet." icon="newspaper-outline" title="No notes" />
      ) : (
        <ListCard count={notes.length} title="Bought before the news">
          {notes.map((note) => (
            <SmartWalletsUiNoteRow
              key={note.id}
              note={note}
              onOpen={(mint) => router.push({ pathname: '/token/[mint]', params: { mint } })}
            />
          ))}
        </ListCard>
      )}
      <CoingeckoAttribution />
    </ShellUiPage>
  )
}
