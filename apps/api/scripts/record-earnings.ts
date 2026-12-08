import { EARNINGS_FIXTURE } from '../src/earnings/demo'
import { recordEarnings } from './recording/earnings'
import { recordSingleFixture } from './recording/single-fixture'

// Records only the earnings fixture and the charts of its tokens. record-fixtures records it with the rest, in one run.
await recordSingleFixture(
  EARNINGS_FIXTURE,
  recordEarnings,
  ({ events, fixture }, target) => `recorded ${events} earnings events as of ${fixture.asOf} to ${target}`,
)
