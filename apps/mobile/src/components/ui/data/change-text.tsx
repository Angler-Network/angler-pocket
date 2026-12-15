import { Text } from '@/components/ui/text'
import { cn } from '@/lib/cn'
import { formatChange, getChangeDirection } from '@/lib/format/change'
import { UNPRICED } from '@/lib/format/format'

const toneClass = { up: 'text-app-up', down: 'text-app-down', flat: 'text-app-muted' } as const

type ChangeTextProps = {
  className?: string
  /** Price change in percent, for example 3.4 for +3.4%; null when unknown. */
  percent: number | null
}

/** A move as plain colored text, green or red for the direction and grey for none: a move of 0.00% is not a gain. */
export function ChangeText({ className, percent }: ChangeTextProps) {
  if (percent === null) {
    return (
      <Text className={cn('text-row text-app-muted', className)} weight="semibold">
        {UNPRICED}
      </Text>
    )
  }
  return (
    <Text className={cn('text-row', toneClass[getChangeDirection(percent)], className)} weight="semibold">
      {formatChange(percent)}
    </Text>
  )
}
