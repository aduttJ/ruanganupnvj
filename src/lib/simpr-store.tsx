/**
 * Client-side store for the SIMPR product surface (milestone 1).
 *
 * Holds the stubbed session, bookings, sync queue, audit log, and settings.
 * Bookings, sync jobs, and audit entries live in memory for the browser
 * session only; settings (Spreadsheet links, calendar embed) are kept in
 * localStorage. Milestone 2 replaces this with Netlify Database via server
 * functions — keep the hook's public shape so screens don't change.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
} from 'react'

import { todayWIB } from './dates'
import {
  DEMO_USER,
  addFaculty,
  addJabatan,
  addLocation,
  buildAuditLog,
  buildBookings,
  buildSyncJobs,
  defaultSettings,
  deleteFaculty,
  deleteJabatan,
  deleteLocation,
  faculties,
  jabatan,
  locations,
  updateFaculty,
  updateJabatan,
  updateLocation,
} from './fixtures'
import { locationName } from './booking-logic'
import type {
  AppSettings,
  AuditEntry,
  Booking,
  Faculty,
  Jabatan,
  Location,
  SyncJob,
} from './types'

const SESSION_KEY = 'simpr.session'
const SETTINGS_KEY = 'simpr.settings'

interface Session {
  username: string
  nama: string
  loginAt: string
}

interface SimprState {
  ready: boolean
  today: string
  session: Session | null
  login: (username: string, password: string) => boolean
  logout: () => void
  bookings: Booking[]
  addBooking: (
    b: Omit<Booking, 'id' | 'createdAt' | 'createdBy' | 'status'>,
  ) => Booking
  cancelBooking: (id: string) => void
  syncJobs: SyncJob[]
  retrySync: (id: string) => void
  audit: AuditEntry[]
  settings: AppSettings
  updateSettings: (patch: Partial<AppSettings>, auditDetail: string) => void
  faculties: Faculty[]
  addFaculty: (nama: string) => void
  updateFaculty: (id: string, patch: Partial<Omit<Faculty, 'id'>>) => void
  deleteFaculty: (id: string) => void
  jabatan: Jabatan[]
  addJabatan: (nama: string, urutanPrioritas: number) => void
  updateJabatan: (id: string, patch: Partial<Omit<Jabatan, 'id'>>) => void
  deleteJabatan: (id: string) => void
  locations: Location[]
  addLocation: (input: Omit<Location, 'id' | 'isActive'>) => void
  updateLocation: (id: string, patch: Partial<Omit<Location, 'id'>>) => void
  deleteLocation: (id: string) => void
}

const Ctx = createContext<SimprState | null>(null)

export function SimprProvider({ children }: { children: React.ReactNode }) {
  const [today] = useState(() => todayWIB())
  const [ready, setReady] = useState(false)
  const [session, setSession] = useState<Session | null>(null)
  const [bookings, setBookings] = useState<Booking[]>(() =>
    buildBookings(today),
  )
  const [syncJobs, setSyncJobs] = useState<SyncJob[]>(() =>
    buildSyncJobs(today),
  )
  const [audit, setAudit] = useState<AuditEntry[]>(() => buildAuditLog(today))
  const [settings, setSettings] = useState<AppSettings>(defaultSettings)
  const [, bumpMaster] = useReducer((n: number) => n + 1, 0)

  // Browser storage is only read after hydration.
  useEffect(() => {
    try {
      const s = sessionStorage.getItem(SESSION_KEY)
      if (s) setSession(JSON.parse(s))
      const st = localStorage.getItem(SETTINGS_KEY)
      if (st) setSettings({ ...defaultSettings, ...JSON.parse(st) })
    } catch {
      /* ignore corrupt storage */
    }
    setReady(true)
  }, [])

  const log = useCallback((action: string, detail: string) => {
    setAudit((prev) => [
      {
        id: `au-${Date.now()}`,
        at: new Date().toISOString(),
        actor: DEMO_USER.username,
        action,
        detail,
      },
      ...prev,
    ])
  }, [])

  const login = useCallback(
    (username: string, password: string) => {
      if (username !== DEMO_USER.username || password !== DEMO_USER.password)
        return false
      const s: Session = {
        username,
        nama: DEMO_USER.nama,
        loginAt: new Date().toISOString(),
      }
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(s))
      setSession(s)
      log('auth.login', 'Login berhasil')
      return true
    },
    [log],
  )

  const logout = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY)
    setSession(null)
  }, [])

  const queueSync = useCallback((bookingId: string) => {
    const now = new Date().toISOString()
    const jobs: SyncJob[] = (['sheet1', 'sheet2', 'calendar'] as const).map(
      (target) => ({
        id: `sj-${bookingId}-${target}-${Date.now()}`,
        bookingId,
        target,
        status: 'pending',
        attempts: 0,
        updatedAt: now,
      }),
    )
    setSyncJobs((prev) => [...jobs, ...prev])
    // Simulated async worker: jobs settle shortly after saving.
    setTimeout(() => {
      setSyncJobs((prev) =>
        prev.map((j) =>
          jobs.some((n) => n.id === j.id)
            ? {
                ...j,
                status: 'success',
                attempts: 1,
                updatedAt: new Date().toISOString(),
              }
            : j,
        ),
      )
    }, 2200)
  }, [])

  const addBooking = useCallback<SimprState['addBooking']>(
    (input) => {
      const b: Booking = {
        ...input,
        id: `bk-${Date.now().toString(36)}`,
        status: 'aktif',
        createdAt: new Date().toISOString(),
        createdBy: DEMO_USER.username,
      }
      setBookings((prev) => [b, ...prev])
      log('booking.create', `${b.kegiatan} · ${locationName(b.locationId)}`)
      queueSync(b.id)
      return b
    },
    [log, queueSync],
  )

  const cancelBooking = useCallback(
    (id: string) => {
      setBookings((prev) => {
        const target = prev.find((b) => b.id === id)
        if (target)
          log(
            'booking.cancel',
            `${target.kegiatan} · ${locationName(target.locationId)}`,
          )
        return prev.map((b) =>
          b.id === id ? { ...b, status: 'dibatalkan' } : b,
        )
      })
      queueSync(id)
    },
    [log, queueSync],
  )

  const retrySync = useCallback((id: string) => {
    setSyncJobs((prev) =>
      prev.map((j) =>
        j.id === id ? { ...j, status: 'pending', attempts: j.attempts + 1 } : j,
      ),
    )
    setTimeout(() => {
      setSyncJobs((prev) =>
        prev.map((j) =>
          j.id === id
            ? {
                ...j,
                status: 'success',
                lastError: undefined,
                updatedAt: new Date().toISOString(),
              }
            : j,
        ),
      )
    }, 1500)
  }, [])

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>, auditDetail: string) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch }
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next))
        return next
      })
      log('config.update', auditDetail)
    },
    [log],
  )

  const handleAddFaculty = useCallback(
    (nama: string) => {
      addFaculty(nama)
      bumpMaster()
      log('master.faculty.create', nama)
    },
    [log],
  )
  const handleUpdateFaculty = useCallback(
    (id: string, patch: Partial<Omit<Faculty, 'id'>>) => {
      updateFaculty(id, patch)
      bumpMaster()
      log('master.faculty.update', patch.nama ?? id)
    },
    [log],
  )
  const handleDeleteFaculty = useCallback(
    (id: string) => {
      const f = faculties.find((x) => x.id === id)
      deleteFaculty(id)
      bumpMaster()
      log('master.faculty.delete', f?.nama ?? id)
    },
    [log],
  )

  const handleAddJabatan = useCallback(
    (nama: string, urutanPrioritas: number) => {
      addJabatan(nama, urutanPrioritas)
      bumpMaster()
      log('master.jabatan.create', nama)
    },
    [log],
  )
  const handleUpdateJabatan = useCallback(
    (id: string, patch: Partial<Omit<Jabatan, 'id'>>) => {
      updateJabatan(id, patch)
      bumpMaster()
      log('master.jabatan.update', patch.nama ?? id)
    },
    [log],
  )
  const handleDeleteJabatan = useCallback(
    (id: string) => {
      const j = jabatan.find((x) => x.id === id)
      deleteJabatan(id)
      bumpMaster()
      log('master.jabatan.delete', j?.nama ?? id)
    },
    [log],
  )

  const handleAddLocation = useCallback(
    (input: Omit<Location, 'id' | 'isActive'>) => {
      addLocation(input)
      bumpMaster()
      log('master.location.create', input.nama)
    },
    [log],
  )
  const handleUpdateLocation = useCallback(
    (id: string, patch: Partial<Omit<Location, 'id'>>) => {
      updateLocation(id, patch)
      bumpMaster()
      log('master.location.update', patch.nama ?? id)
    },
    [log],
  )
  const handleDeleteLocation = useCallback(
    (id: string) => {
      const l = locations.find((x) => x.id === id)
      deleteLocation(id)
      bumpMaster()
      log('master.location.delete', l?.nama ?? id)
    },
    [log],
  )

  // faculties/jabatan/locations are live module bindings reassigned by the handlers above;
  // listing them lets this memo recompute when master data changes.
  const value = useMemo<SimprState>(
    () => ({
      ready,
      today,
      session,
      login,
      logout,
      bookings,
      addBooking,
      cancelBooking,
      syncJobs,
      retrySync,
      audit,
      settings,
      updateSettings,
      faculties,
      addFaculty: handleAddFaculty,
      updateFaculty: handleUpdateFaculty,
      deleteFaculty: handleDeleteFaculty,
      jabatan,
      addJabatan: handleAddJabatan,
      updateJabatan: handleUpdateJabatan,
      deleteJabatan: handleDeleteJabatan,
      locations,
      addLocation: handleAddLocation,
      updateLocation: handleUpdateLocation,
      deleteLocation: handleDeleteLocation,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      ready,
      today,
      session,
      login,
      logout,
      bookings,
      addBooking,
      cancelBooking,
      syncJobs,
      retrySync,
      audit,
      settings,
      updateSettings,
      handleAddFaculty,
      handleUpdateFaculty,
      handleDeleteFaculty,
      handleAddJabatan,
      handleUpdateJabatan,
      handleDeleteJabatan,
      handleAddLocation,
      handleUpdateLocation,
      handleDeleteLocation,
      faculties,
      jabatan,
      locations,
    ],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useSimpr() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useSimpr must be used inside <SimprProvider>')
  return ctx
}
