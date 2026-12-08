import { AFTER_HOURS_FIXTURE } from '../src/after-hours/demo'
import { recordAfterHours } from './recording/after-hours'
import { recordSingleFixture } from './recording/single-fixture'

// Records only the After Hours fixture and the charts of its tokens. record-fixtures records it with the rest, in one run.
await recordSingleFixture(
  AFTER_HOURS_FIXTURE,
  recordAfterHours,
  ({ items, closedAtPublish }, target) =>
    `recorded ${items} feed items (${closedAtPublish} published while the market was closed) to ${target}`,
)
