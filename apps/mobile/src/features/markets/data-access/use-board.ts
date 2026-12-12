import type { Board } from '@angler-pocket/shared'
import { useQuery } from '@tanstack/react-query'

import { AFTER_HOURS_QUERY_STALE_MS } from '@/config'
import { refetchWhileJustClosed } from '@/features/after-hours/data-access/use-after-hours'
import { apiClient } from '@/features/api/data-access/api'
import { type ApiFailure, unwrap } from '@/features/api/data-access/api-client'
import { retryApiQuery } from '@/features/api/data-access/retry-api-query'
import { loadBoard, saveBoard } from '@/features/markets/data-access/board-store'

const HTTP_NOT_FOUND = 404

/** A backend older than the board route answers 404 for it; the screens then build their rows from the feed. */
function isMissingRoute(failure: ApiFailure | null): boolean {
  return failure?.error.kind === 'http' && failure.error.status === HTTP_NOT_FOUND
}

/**
 * The board of every tokenized stock. The last board is kept in storage and shown at once while the new one is on its
 * way (`fromCache`). `unsupported` is true for a backend that has no board route.
 */
export function useBoard() {
  const saved = useQuery({ queryKey: ['board-saved'], queryFn: loadBoard, staleTime: Infinity })
  const live = useQuery<Board, ApiFailure>({
    // Under the feed's key, so that what refreshes the feed (the bell, a return to the screen) refreshes the board.
    queryKey: ['after-hours', 'board'],
    queryFn: async () => {
      const board = unwrap(await apiClient.getBoard())
      void saveBoard(board)
      return board
    },
    staleTime: AFTER_HOURS_QUERY_STALE_MS,
    refetchInterval: (query) => refetchWhileJustClosed(query.state.data?.market),
    retry: (count, failure) => !isMissingRoute(failure) && retryApiQuery(count, failure),
  })

  const unsupported = isMissingRoute(live.error)
  // A backend with no board has nothing to show a saved board for.
  const data = unsupported ? undefined : (live.data ?? saved.data ?? undefined)
  return {
    data,
    error: live.error,
    fromCache: live.data === undefined && data !== undefined,
    isRefreshing: live.isRefetching,
    refetch: () => void live.refetch(),
    // Nothing to show yet: the saved board is still being read, or the first answer is on its way.
    isPending: data === undefined && !unsupported && live.error === null,
    unsupported,
  }
}
