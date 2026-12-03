/**
 * Domain types for SIMPR. These mirror the data model in PLAN.md so the
 * fixtures can later be swapped for Netlify Database queries without
 * touching the screens.
 */

export type BookingType = 'ruangan' | 'sarpras' | 'guest_house'
export type BookingStatus = 'aktif' | 'dibatalkan' | 'selesai'
export type BookingSource = 'manual' | 'pdf'
export type LocationKategori = 'ruangan' | 'tempat' | 'guest_house'

export interface Faculty {
  id: string
  nama: string
  isActive: boolean
}

export interface Jabatan {
  id: string
  nama: string
  urutanPrioritas: number
  isActive: boolean
}

export interface Location {
  id: string
  nama: string
  kategori: LocationKategori
  kapasitas: number
  isActive: boolean
  aliases: string[]
}

export interface SarprasItem {
  nama: string
  qty: number
}

export interface Booking {
  id: string
  type: BookingType
  peminjamNama: string
  peminjamNim?: string
  jabatanId: string
  fakultasId: string
  kegiatan: string
  noSurat: string
  /** ISO date YYYY-MM-DD */
  tglSurat: string
  tglMulai: string
  tglSelesai: string
  /** HH:MM — required for ruangan & sarpras */
  jamMulai?: string
  jamSelesai?: string
  locationId: string
  keterangan?: string
  detailWaktu?: string
  /** sarpras only */
  items?: SarprasItem[]
  /** guest house only — one room per line */
  nomorKamar?: string
  acara?: string
  pemakai?: string
  catatan?: string
  source: BookingSource
  status: BookingStatus
  /** ISO datetime */
  createdAt: string
  createdBy: string
}

export type SyncTarget = 'sheet1' | 'sheet2' | 'calendar'
export type SyncStatus = 'pending' | 'success' | 'failed'

export interface SyncJob {
  id: string
  bookingId: string
  target: SyncTarget
  status: SyncStatus
  attempts: number
  lastError?: string
  updatedAt: string
}

export interface AuditEntry {
  id: string
  at: string
  actor: string
  action: string
  detail: string
}

export interface AppSettings {
  spreadsheet1Url: string
  spreadsheet2Url: string
  calendarEmbedUrl: string
}
