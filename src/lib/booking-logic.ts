/** Pure booking rules shared by the input form, calendar, and recap screens. */
import { timeToMinutes } from './dates'
import { faculties, jabatan, locations } from './fixtures'
import type { Booking, BookingType, LocationKategori } from './types'

export const TYPE_META: Record<
  BookingType,
  { label: string; short: string; kategori: LocationKategori; dot: string; chip: string; bar: string }
> = {
  ruangan: {
    label: 'Peminjaman Ruangan',
    short: 'Ruangan',
    kategori: 'ruangan',
    dot: 'bg-ruangan',
    chip: 'bg-ruangan/12 text-ruangan border-ruangan/25',
    bar: 'bg-ruangan',
  },
  sarpras: {
    label: 'Peminjaman Sarpras',
    short: 'Sarpras',
    kategori: 'tempat',
    dot: 'bg-sarpras',
    chip: 'bg-sarpras/12 text-sarpras border-sarpras/30',
    bar: 'bg-sarpras',
  },
  guest_house: {
    label: 'Peminjaman Guest House',
    short: 'Guest House',
    kategori: 'guest_house',
    dot: 'bg-gh',
    chip: 'bg-gh/12 text-gh border-gh/30',
    bar: 'bg-gh',
  },
}

export const KATEGORI_LABEL: Record<LocationKategori, string> = {
  ruangan: 'Ruangan',
  tempat: 'Tempat / Sarpras',
  guest_house: 'Guest House',
}

export const STATUS_META = {
  aktif: { label: 'Aktif', className: 'bg-gh/12 text-gh border-gh/30' },
  selesai: { label: 'Selesai', className: 'bg-muted text-muted-foreground border-border' },
  dibatalkan: { label: 'Dibatalkan', className: 'bg-konflik/10 text-konflik border-konflik/30 line-through decoration-1' },
} as const

export const locationById = (id: string) => locations.find((l) => l.id === id)
export const facultyById = (id: string) => faculties.find((f) => f.id === id)
export const jabatanById = (id: string) => jabatan.find((j) => j.id === id)

export const locationName = (id: string) => locationById(id)?.nama ?? '—'
export const facultyName = (id: string) => facultyById(id)?.nama ?? '—'
export const jabatanName = (id: string) => jabatanById(id)?.nama ?? '—'

export function locationsFor(type: BookingType) {
  return locations.filter((l) => l.isActive && l.kategori === TYPE_META[type].kategori)
}

function rangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  return aStart <= bEnd && bStart <= aEnd
}

function timesOverlap(a?: string, b?: string, c?: string, d?: string) {
  // When either side has no time (e.g. guest house) treat it as all-day.
  if (!a || !b || !c || !d) return true
  return timeToMinutes(a) < timeToMinutes(d) && timeToMinutes(c) < timeToMinutes(b)
}

function rooms(text?: string) {
  return new Set(
    (text ?? '')
      .split(/[\n,]/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  )
}

export type DraftForConflict = Pick<
  Booking,
  'type' | 'locationId' | 'tglMulai' | 'tglSelesai' | 'jamMulai' | 'jamSelesai' | 'nomorKamar'
>

/** Active bookings that clash with the draft (same location, overlapping date + time / room). */
export function findConflicts(draft: DraftForConflict, all: Booking[], ignoreId?: string): Booking[] {
  if (!draft.locationId || !draft.tglMulai) return []
  const end = draft.tglSelesai || draft.tglMulai
  return all.filter((b) => {
    if (b.id === ignoreId || b.status !== 'aktif' || b.locationId !== draft.locationId) return false
    if (!rangesOverlap(draft.tglMulai, end, b.tglMulai, b.tglSelesai)) return false
    if (draft.type === 'guest_house') {
      const mine = rooms(draft.nomorKamar)
      const theirs = rooms(b.nomorKamar)
      if (mine.size === 0 || theirs.size === 0) return false
      return [...mine].some((r) => theirs.has(r))
    }
    return timesOverlap(draft.jamMulai, draft.jamSelesai, b.jamMulai, b.jamSelesai)
  })
}

export function findDuplicateLetter(noSurat: string, tglSurat: string, all: Booking[]) {
  const n = noSurat.trim().toLowerCase()
  if (!n || !tglSurat) return undefined
  return all.find((b) => b.noSurat.trim().toLowerCase() === n && b.tglSurat === tglSurat)
}

/** Bookings active on a given day. */
export function bookingsOn(day: string, all: Booking[]) {
  return all.filter((b) => b.status !== 'dibatalkan' && b.tglMulai <= day && day <= b.tglSelesai)
}

export function timeRange(b: Pick<Booking, 'jamMulai' | 'jamSelesai'>) {
  return b.jamMulai && b.jamSelesai ? `${b.jamMulai} s.d ${b.jamSelesai}` : 'Sepanjang hari'
}

export function bookingDetail(b: Booking) {
  if (b.type === 'sarpras') return (b.items ?? []).map((i) => `${i.nama} (${i.qty})`).join(', ')
  if (b.type === 'guest_house')
    return [`Kamar ${(b.nomorKamar ?? '').split('\n').join(', ')}`, b.pemakai].filter(Boolean).join(' · ')
  return b.keterangan ?? ''
}
