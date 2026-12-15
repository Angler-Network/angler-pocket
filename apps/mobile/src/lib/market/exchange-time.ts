/** The clock of an exchange: the zone its days and hours are in, and how the app names that zone. */
export type ExchangeClock = {
  timeZone: string
  zoneLabel: string
}

export function weekdayAt(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone }).format(new Date(iso))
}

export function timeAt(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone }).format(new Date(iso))
}

function zoneNameAt(iso: string, timeZone?: string): string {
  const part = new Intl.DateTimeFormat('en-US', { timeZoneName: 'short', timeZone })
    .formatToParts(new Date(iso))
    .find((p) => p.type === 'timeZoneName')
  return part?.value ?? ''
}

/** An instant on the clock of the exchange, for example "Mon 9:30 AM ET". */
export function formatTimeOnExchange(iso: string, clock: ExchangeClock): string {
  return `${weekdayAt(iso, clock.timeZone)} ${timeAt(iso, clock.timeZone)} ${clock.zoneLabel}`
}

/**
 * The same instant on the clock of the phone (`localZone`, undefined for the zone of the device), or null when it reads
 * the same there: "2:30 PM GMT" or "Tue 1:30 AM GMT+3".
 */
export function formatTimeOnPhone(iso: string, clock: ExchangeClock, localZone?: string): string | null {
  const time = timeAt(iso, localZone)
  const sameDay = weekdayAt(iso, localZone) === weekdayAt(iso, clock.timeZone)
  if (time === timeAt(iso, clock.timeZone) && sameDay) return null
  const day = sameDay ? '' : `${weekdayAt(iso, localZone)} `
  return `${day}${time} ${zoneNameAt(iso, localZone)}`.trim()
}

/** `exchangeText` with the time of the phone in brackets when it reads differently: "Mon 9:30 AM ET (5:30 PM GMT+3)". */
export function withTimeOnPhone(exchangeText: string, iso: string, clock: ExchangeClock, localZone?: string): string {
  const local = formatTimeOnPhone(iso, clock, localZone)
  return local === null ? exchangeText : `${exchangeText} (${local})`
}
