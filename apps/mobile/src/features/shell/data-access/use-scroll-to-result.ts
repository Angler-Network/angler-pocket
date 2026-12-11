import { useCallback, useEffect, useRef } from 'react'
import type { ScrollViewInstance } from 'react-native'

/**
 * Scrolls a page to its end once a result has appeared and the page has grown to hold it, so on a small phone the result
 * and the button under it are in view. Give the ref and the callback to ShellUiPage. `result` is null while there is none.
 */
export function useScrollToResult(result: unknown) {
  const scrollRef = useRef<ScrollViewInstance>(null)
  const waitingForGrowth = useRef(false)

  useEffect(() => {
    waitingForGrowth.current = result !== null
  }, [result])

  const onContentSizeChange = useCallback(() => {
    if (!waitingForGrowth.current) return
    waitingForGrowth.current = false
    scrollRef.current?.scrollToEnd({ animated: true })
  }, [])

  return { onContentSizeChange, scrollRef }
}
