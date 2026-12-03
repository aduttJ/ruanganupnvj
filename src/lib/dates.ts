/** Date helpers pinned to Asia/Jakarta (WIB) so server and browser agree. */

export const TZ = 'Asia/Jakarta'

/** Today's date in WIB as YYYY-MM-DD. */
export function todayWIB(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days))
  return dt.toISOString().slice(0, 10)
}

export function daysBetween(from: string, to: string): string[] {
  const out: string[] = []
  let cur = from
  let guard = 0
  while (cur <= to && guard < 370) {
    out.push(cur)
    cur = addDays(cur, 1)
    guard++
  }
  return out
}

function utcDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d, 12))
}

/** "Kamis, 3 Desember 2026" */
export function formatLongDate(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(utcDate(iso))
}

/** "03/12/2026" */
export function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

/** "3 Des" */
export function formatDayMonth(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
  }).format(utcDate(iso))
}

/** "Desember 2026" */
export function formatMonthYear(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  }).format(utcDate(iso))
}

/** "03/12/2026 09:14 WIB" from an ISO datetime */
export function formatDateTimeWIB(isoDateTime: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date(isoDateTime))
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  return `${get('day')}/${get('month')}/${get('year')} ${get('hour')}:${get('minute')} WIB`
}

/** Build an ISO datetime for a WIB date + time. */
export function wibDateTime(iso: string, hhmm: string): string {
  return `${iso}T${hhmm}:00+07:00`
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}
