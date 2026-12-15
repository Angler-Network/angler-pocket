import { AFTER_HOURS_FIXTURE } from '../../src/demo/after-hours'
import { recordAfterHours } from './reads/after-hours'
import { recordSingleFixture } from './reads/single-fixture'

// Records only the After Hours fixture and the charts of its tokens. record-fixtures records it with the rest, in one run.
await recordSingleFixture(
  AFTER_HOURS_FIXTURE,
  recordAfterHours,
  ({ items, closedAtPublish }, target) =>
    `recorded ${items} feed items (${closedAtPublish} published while the market was closed) to ${target}`,
)
