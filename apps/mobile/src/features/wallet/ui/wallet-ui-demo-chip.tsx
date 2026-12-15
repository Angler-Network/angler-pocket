import { Chip } from 'heroui-native/chip'

/** Marks data that comes from the recorded fixtures of the backend, not from live sources. */
export function DemoChip() {
  return (
    <Chip className="rounded-md" color="warning" size="sm" variant="soft">
      Demo data
    </Chip>
  )
}
