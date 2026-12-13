import { Button } from '@/components/button'
import { Card } from '@/components/ui/card'
import { StateFrame } from '@/components/ui/state-frame'
import { View } from 'react-native'

type PortfolioUiEmptyProps = {
  /** Null when there is no sample wallet to offer, or the sample is the wallet in view. */
  onSeeSample: (() => void) | null
  onBrowseStocks: () => void
}

/** A wallet with nothing to show: two ways on, to a wallet that has stocks and to the stocks themselves. */
export function PortfolioUiEmpty({ onBrowseStocks, onSeeSample }: PortfolioUiEmptyProps) {
  return (
    <Card>
      <StateFrame
        framed={false}
        action={
          <View className="gap-2">
            {onSeeSample === null ? null : (
              <Button onPress={onSeeSample} size="lg" testID="see-sample-wallet">
                See a sample wallet
              </Button>
            )}
            <Button onPress={onBrowseStocks} size="lg" testID="browse-stocks" variant="outline">
              Browse stocks
            </Button>
          </View>
        }
        description="Tokens and tokenized stocks you hold show up here, with what moved them and the news about them."
        icon="wallet-outline"
        title="This wallet is empty."
      />
    </Card>
  )
}
