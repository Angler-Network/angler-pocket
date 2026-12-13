function formatClock(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone }).format(
    new Date(iso),
  )
}

/**
 * The status line of the alerts card: how many stocks are followed and, when alerts are on, when the background check
 * last ran, so that a quiet weekend does not look like a dead app. "Following 2 stocks · last checked 21:05".
 */
export function followingStatus(
  count: number,
  alertsOn: boolean,
  lastCheckedAt: string | null,
  timeZone?: string,
): string {
  const followed = count === 0 ? 'Following no stocks' : `Following ${count} ${count === 1 ? 'stock' : 'stocks'}`
  if (!alertsOn) return `${followed} · alerts are off`
  return lastCheckedAt === null
    ? `${followed} · not checked yet`
    : `${followed} · last checked ${formatClock(lastCheckedAt, timeZone)}`
}
