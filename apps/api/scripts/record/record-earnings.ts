import { EARNINGS_FIXTURE } from '../../src/demo/earnings'
import { recordEarnings } from './reads/earnings'
import { recordSingleFixture } from './reads/single-fixture'

// Records only the earnings fixture and the charts of its tokens. record-fixtures records it with the rest, in one run.
await recordSingleFixture(
  EARNINGS_FIXTURE,
  recordEarnings,
  ({ events, fixture }, target) => `recorded ${events} earnings events as of ${fixture.asOf} to ${target}`,
)
