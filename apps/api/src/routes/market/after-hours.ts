import type { AfterHoursFeed, Board } from '@angler-pocket/shared'
import { Hono } from 'hono'

import type { BoardService } from '../../after-hours/board/board'
import type { AfterHoursService } from '../../after-hours/service'
import { marketErrors } from '../errors'

export function afterHoursRoutes(service: AfterHoursService, board: BoardService) {
  const routes = new Hono()

  routes.onError(marketErrors)

  routes.get('/after-hours', async (c) => c.json<AfterHoursFeed>(await service.feed()))
  routes.get('/after-hours/board', async (c) => c.json<Board>(await board.board()))

  return routes
}
