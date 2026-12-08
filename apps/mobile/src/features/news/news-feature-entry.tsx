import { Card } from '@/components/card'
import { EmptyState } from '@/components/empty-state'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'

export function NewsFeatureEntry() {
  return (
    <ShellUiPage>
      <Card>
        <EmptyState
          description="News about the tokens in your wallet, with the price reaction next to it, will show here."
          icon="newspaper-outline"
          title="News is coming"
        />
      </Card>
    </ShellUiPage>
  )
}
