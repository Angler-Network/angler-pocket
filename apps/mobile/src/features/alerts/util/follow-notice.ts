/** `test_none`: the news loaded and has nothing to alert on; `test_unloaded`: the news did not load. */
export type AlertsNotice = 'blocked' | 'unavailable' | 'failed' | 'test_sent' | 'test_none' | 'test_unloaded'

/** What the sheet of a first Follow says about the outcome of Allow or of the sample alert. */
const FOLLOW_NOTICE_TEXT: Partial<Record<AlertsNotice, string>> = {
  blocked: 'Allow notifications for Angler Pocket in the system settings.',
  unavailable: 'This phone does not run background checks for the app right now. Check the battery settings.',
  failed: 'That did not work. Check your connection and try again.',
  test_sent: 'Sample alert sent. Look at your notifications.',
  test_none: 'No news yet, so there is nothing to alert on.',
  test_unloaded: 'The news did not load, so no test alert was sent. Try again in a moment.',
}

export function followNoticeText(notice: AlertsNotice | null): string | null {
  return notice === null ? null : (FOLLOW_NOTICE_TEXT[notice] ?? null)
}
