const clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })
const recorded = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

/** "9:14 PM", on the clock of the phone. */
export function formatClock(iso: string): string {
  return clock.format(new Date(iso))
}

/** The footer of a widget that draws recorded data: "Recorded Dec 9, 7:42 AM". */
export function formatRecorded(iso: string): string {
  return `Recorded ${recorded.format(new Date(iso))}`
}
