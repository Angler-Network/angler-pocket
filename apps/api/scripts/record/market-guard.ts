import { TOKENIZED_STOCK_EXCHANGE } from '../../src/market/exchange'
import { loadSessions } from '../../src/market/sessions'
import { RECORDER } from './config'
import { MS_PER_MINUTE } from '../../src/core/time'

type Session = { open: number; close: number }

/**
 * The demo replays the recording at the time it was made, so a recording made while the exchange is open shows "Market open"
 * and the After Hours story, the headline of the app, does not show. This refuses a run while the exchange is open or opens
 * within `RECORDER.minClosedMinutes`, and says when to run it. `force` skips the check, for tests of the recorders.
 */
export function assertMarketClosed(
  at: Date,
  force: boolean,
  sessions: readonly Session[] = loadSessions().exchanges[TOKENIZED_STOCK_EXCHANGE],
): void {
  if (force) return
  const time = at.getTime()
  const first = sessions.at(0)
  const last = sessions.at(-1)
  // Outside the calendar the state would be a guess, and a guess here records an open market: refuse, whatever it says.
  if (first === undefined || last === undefined || time < first.open || time >= last.close) {
    throw new Error(
      `${TOKENIZED_STOCK_EXCHANGE} has no sessions for ${at.toISOString()}: regenerate data/market-sessions.json, or pass --force`,
    )
  }
  const current = sessions.find((session) => session.open <= time && time < session.close)
  const next = sessions.find((session) => session.open > time)
  const exchange = TOKENIZED_STOCK_EXCHANGE
  if (current !== undefined) {
    throw new Error(
      `${exchange} is open until ${new Date(current.close).toISOString()}: record the fixtures after that close, or pass --force`,
    )
  }
  if (next !== undefined && next.open - time < RECORDER.minClosedMinutes * MS_PER_MINUTE) {
    const afterwards = sessions.find((session) => session.open >= next.close)
    throw new Error(
      `${exchange} opens at ${new Date(next.open).toISOString()}, less than ${RECORDER.minClosedMinutes} minutes from now: ` +
        `record the fixtures after the close at ${new Date(next.close).toISOString()}` +
        (afterwards === undefined ? '' : ` (the one after is ${new Date(afterwards.close).toISOString()})`) +
        ', or pass --force',
    )
  }
}

/** True when the command line asks to skip the market check. */
export const forced = (argv: readonly string[]): boolean => argv.includes('--force')
