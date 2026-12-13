const clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })
const recorded = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
})

/**
 * "9:14 PM GMT+3", on the clock of the phone, with its zone. Not "5m ago": the widget is drawn at most every 30 minutes, and
 * a relative time would be stale for most of that.
 */
export function formatClock(iso: string): string {
  return clock.format(new Date(iso))
}

/** The footer of a widget that draws recorded data: "Recorded Dec 9, 7:42 AM GMT". */
export function formatRecorded(iso: string): string {
  return `Recorded ${recorded.format(new Date(iso))}`
}
