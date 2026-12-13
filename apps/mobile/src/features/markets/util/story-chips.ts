import type { AfterHoursItem } from '@angler-pocket/shared'

import { exchangeWeekday } from './market-clock'
import type { MarketPhase } from './market-phase'

type StoryMoves = Pick<
  AfterHoursItem,
  'market' | 'moveSessionPct' | 'moveSinceLastClosePct' | 'moveSincePublishPct' | 'moveToOpenPct'
>

export type MoveChip = { changePct: number; since: string }

/**
 * The moves under a headline, each with what it is since. Closed: since the last close ("since Fri close"). Just after
 * the bell, when that move is still empty: the session that ended ("today"). Open: to the bell and today. Then, when the
 * feed has it, since the story ("since the news"). A move the feed has no number for is left out.
 */
export function storyMoveChips(item: StoryMoves, phase: MarketPhase): MoveChip[] {
  const chips: MoveChip[] = []
  const add = (changePct: number | null, since: string) => {
    if (changePct !== null) chips.push({ changePct, since })
  }
  if (phase === 'open') {
    add(item.moveToOpenPct, 'by the open')
    add(item.moveSessionPct, 'today')
  } else if (phase === 'just-closed') {
    add(item.moveSessionPct, 'today')
  } else {
    add(item.moveSinceLastClosePct, `since ${exchangeWeekday(item.market.lastCloseAt)} close`)
  }
  add(item.moveSincePublishPct, 'since the news')
  return chips
}
