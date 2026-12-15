import { Text } from '@/components/ui/text'

/** The market a headline is about, as Angler News writes it: "$NVDA", 13 and semibold in ink. */
export function SymbolChip({ symbol }: { symbol: string }) {
  return (
    <Text className="max-w-48 text-label" numberOfLines={1} weight="semibold">
      ${symbol}
    </Text>
  )
}
