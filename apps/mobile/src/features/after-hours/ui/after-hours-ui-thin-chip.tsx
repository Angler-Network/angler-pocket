import { Chip } from 'heroui-native/chip'

/** The top pool of the token is below the floor of the backend: the price can jump on a small trade. */
export function AfterHoursUiThinChip() {
  return (
    <Chip color="warning" size="sm" variant="soft">
      Thin liquidity
    </Chip>
  )
}
