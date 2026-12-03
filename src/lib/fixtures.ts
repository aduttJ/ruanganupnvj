/**
 * In-memory data store for the SIMPR product surface (milestone 1).
 *
 * Starts empty — no sample bookings or master data — so real entries are the
 * only data shown. Every screen reads from this module through
 * `simpr-store.tsx`. When Netlify Database is wired up (see PLAN.md,
 * milestone 2), replace these exports with server-function queries and keep
 * the shapes from `types.ts`.
 */
import type {
  AppSettings,
  AuditEntry,
  Booking,
  Faculty,
  Jabatan,
  Location,
  SyncJob,
} from './types'

export const DEMO_USER = {
  username: 'admin',
  password: 'sarpras2026',
  nama: 'Rahmawati Pertiwi',
}

function slugify(nama: string) {
  return nama
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 24)
}

export let faculties: Faculty[] = []

export let jabatan: Jabatan[] = []

export let locations: Location[] = []

export function addFaculty(nama: string): Faculty {
  const f: Faculty = {
    id: `fak-${slugify(nama)}-${Date.now().toString(36)}`,
    nama,
    isActive: true,
  }
  faculties = [...faculties, f]
  return f
}
export function updateFaculty(id: string, patch: Partial<Omit<Faculty, 'id'>>) {
  faculties = faculties.map((f) => (f.id === id ? { ...f, ...patch } : f))
}
export function deleteFaculty(id: string) {
  faculties = faculties.filter((f) => f.id !== id)
}

export function addJabatan(nama: string, urutanPrioritas: number): Jabatan {
  const j: Jabatan = {
    id: `jab-${slugify(nama)}-${Date.now().toString(36)}`,
    nama,
    urutanPrioritas,
    isActive: true,
  }
  jabatan = [...jabatan, j]
  return j
}
export function updateJabatan(id: string, patch: Partial<Omit<Jabatan, 'id'>>) {
  jabatan = jabatan.map((j) => (j.id === id ? { ...j, ...patch } : j))
}
export function deleteJabatan(id: string) {
  jabatan = jabatan.filter((j) => j.id !== id)
}

export function addLocation(
  input: Omit<Location, 'id' | 'isActive'>,
): Location {
  const l: Location = {
    ...input,
    id: `loc-${slugify(input.nama)}-${Date.now().toString(36)}`,
    isActive: true,
  }
  locations = [...locations, l]
  return l
}
export function updateLocation(
  id: string,
  patch: Partial<Omit<Location, 'id'>>,
) {
  locations = locations.map((l) => (l.id === id ? { ...l, ...patch } : l))
}
export function deleteLocation(id: string) {
  locations = locations.filter((l) => l.id !== id)
}

export const defaultSettings: AppSettings = {
  spreadsheet1Url: '',
  spreadsheet2Url: '',
  calendarEmbedUrl: '',
}

/** No sample bookings — the app starts with a clean slate; everything comes from real entries. */
export function buildBookings(_today: string): Booking[] {
  return []
}

export function buildSyncJobs(_today: string): SyncJob[] {
  return []
}

export function buildAuditLog(_today: string): AuditEntry[] {
  return []
}