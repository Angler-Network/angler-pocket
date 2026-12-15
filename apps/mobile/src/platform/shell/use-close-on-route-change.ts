import { usePathname } from 'expo-router'
import { useEffect, useRef } from 'react'

/**
 * A sheet is a window over the whole app: a route that opens another screen (a tap on a notification, a link) must not
 * leave it on top of that screen. Closes the sheet when the route changes while it is open.
 */
export function useCloseOnRouteChange(open: boolean, close: () => void): void {
  const pathname = usePathname()
  const openedOn = useRef<string | null>(null)

  useEffect(() => {
    if (!open) {
      openedOn.current = null
    } else if (openedOn.current === null) {
      openedOn.current = pathname
    } else if (openedOn.current !== pathname) {
      close()
    }
  }, [close, open, pathname])
}
