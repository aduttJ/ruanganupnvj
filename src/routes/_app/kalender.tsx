import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { CalendarDays, CalendarX2, LayoutGrid, ListOrdered, Plus, Settings2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { EmptyState, PageHeader, TypeBadge } from '@/components/simpr/common'
import {
  KATEGORI_LABEL,
  TYPE_META,
  bookingsOn,
  facultyName,
  locationName,
  timeRange,
} from '@/lib/booking-logic'
import { daysBetween, formatDayMonth, formatLongDate, timeToMinutes } from '@/lib/dates'
import { locations } from '@/lib/fixtures'
import { useSimpr } from '@/lib/simpr-store'
import type { Booking, BookingType, LocationKategori } from '@/lib/types'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/_app/kalender')({
  head: () => ({ meta: [{ title: 'Kalender & Ketersediaan · SIMPR' }] }),
  component: Kalender,
})

const START = 7 * 60
const END = 18 * 60
const HOURS = Array.from({ length: 12 }, (_, i) => 7 + i)

type View = 'grid' | 'agenda' | 'google'
const KAT_TO_TYPE: Record<LocationKategori, BookingType> = { ruangan: 'ruangan', tempat: 'sarpras', guest_house: 'guest_house' }

function Kalender() {
  const { bookings, today, settings } = useSimpr()
  const [dari, setDari] = useState(today)
  const [sampai, setSampai] = useState(today)
  const [kategori, setKategori] = useState<'semua' | LocationKategori>('semua')
  const [view, setView] = useState<View>('grid')
  const [day, setDay] = useState(today)

  const end = sampai < dari ? dari : sampai
  const days = daysBetween(dari, end)
  const activeDay = days.includes(day) ? day : days[0]
  const locs = locations.filter((l) => l.isActive && (kategori === 'semua' || l.kategori === kategori))
  const locIds = new Set(locs.map((l) => l.id))
  const inRange = bookings.filter((b) => b.status !== 'dibatalkan' && locIds.has(b.locationId) && b.tglMulai <= end && dari <= b.tglSelesai)
  const freeCount = locs.filter((l) => !inRange.some((b) => b.locationId === l.id)).length

  const resetToday = () => {
    setDari(today)
    setSampai(today)
    setDay(today)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Jadwal"
        title="Kalender & Ketersediaan"
        description="Lihat penggunaan setiap lokasi per hari dengan detail jam, atau cari ketersediaan dalam rentang tanggal."
        actions={
          <Button asChild>
            <Link to="/peminjaman">
              <Plus /> Input peminjaman
            </Link>
          </Button>
        }
      />

      <div className="flex flex-col gap-4 rounded-lg border bg-card p-4 lg:flex-row lg:items-end">
        <div className="grid flex-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="dari">Dari</Label>
            <Input id="dari" type="date" value={dari} onChange={(e) => e.target.value && setDari(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sampai">Sampai</Label>
            <Input id="sampai" type="date" value={end} min={dari} onChange={(e) => e.target.value && setSampai(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Kategori lokasi</Label>
            <Select value={kategori} onValueChange={(v) => setKategori(v as typeof kategori)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="semua">Semua kategori</SelectItem>
                {(Object.keys(KATEGORI_LABEL) as LocationKategori[]).map((k) => (
                  <SelectItem key={k} value={k}>
                    {KATEGORI_LABEL[k]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={resetToday}>
            Hari ini
          </Button>
          <div className="flex rounded-md border p-0.5" role="group" aria-label="Tampilan">
            {([
              ['grid', 'Grid', LayoutGrid],
              ['agenda', 'Agenda', ListOrdered],
              ['google', 'Google Calendar', CalendarDays],
            ] as const).map(([v, label, Icon]) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                aria-pressed={view === v}
                className={cn(
                  'flex items-center gap-1.5 rounded px-3 py-1.5 text-sm transition-colors motion-reduce:transition-none',
                  view === v ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Icon className="size-4" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {view !== 'google' && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <p>
            <span className="font-display text-2xl font-bold tabular">{freeCount}</span>
            <span className="text-muted-foreground"> dari {locs.length} lokasi kosong penuh</span>
            <span className="text-muted-foreground"> · {days.length === 1 ? formatLongDate(dari) : `${formatDayMonth(dari)} – ${formatDayMonth(end)}`}</span>
          </p>
          <div className="ml-auto flex items-center gap-4 text-xs text-muted-foreground">
            {(Object.keys(TYPE_META) as BookingType[]).map((t) => (
              <span key={t} className="flex items-center gap-1.5">
                <span className={cn('size-2.5 rounded-sm', TYPE_META[t].dot)} /> {TYPE_META[t].short}
              </span>
            ))}
          </div>
        </div>
      )}

      {view === 'grid' && (
        <>
          {days.length > 1 && (
            <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Pilih hari">
              {days.map((d) => (
                <button
                  key={d}
                  role="tab"
                  aria-selected={d === activeDay}
                  onClick={() => setDay(d)}
                  className={cn(
                    'shrink-0 rounded-md border px-3 py-1.5 font-mono text-xs transition-colors motion-reduce:transition-none',
                    d === activeDay ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted',
                  )}
                >
                  {formatDayMonth(d)}
                  <span className="ml-1.5 opacity-70">{bookingsOn(d, inRange).length}</span>
                </button>
              ))}
            </div>
          )}
          <RoomGrid day={activeDay} locs={locs} bookings={bookingsOn(activeDay, inRange)} />
        </>
      )}

      {view === 'agenda' && <Agenda days={days} bookings={inRange} />}

      {view === 'google' && <GoogleEmbed url={settings.calendarEmbedUrl} />}
    </div>
  )
}

function RoomGrid({ day, locs, bookings }: { day: string; locs: typeof locations; bookings: Booking[] }) {
  const pct = (m: number) => ((Math.min(Math.max(m, START), END) - START) / (END - START)) * 100
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className="overflow-x-auto">
        <div className="min-w-[56rem]">
          <div className="grid grid-cols-[14rem_1fr] border-b bg-muted/60">
            <p className="px-4 py-2.5 text-xs font-medium text-muted-foreground">{formatLongDate(day)}</p>
            <div className="relative">
              {HOURS.map((h, i) => (
                <span
                  key={h}
                  className="absolute top-2.5 -translate-x-1/2 font-mono text-[10px] text-muted-foreground first:translate-x-0 last:-translate-x-full"
                  style={{ left: `${(i / (HOURS.length - 1)) * 100}%` }}
                >
                  {String(h).padStart(2, '0')}:00
                </span>
              ))}
            </div>
          </div>
          {locs.map((l) => {
            const own = bookings.filter((b) => b.locationId === l.id)
            return (
              <div key={l.id} className="group grid grid-cols-[14rem_1fr] border-b last:border-b-0">
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{l.nama}</p>
                    <p className="text-[11px] text-muted-foreground">{KATEGORI_LABEL[l.kategori]}</p>
                  </div>
                  <Button variant="ghost" size="icon-xs" asChild className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100">
                    <Link to="/peminjaman" search={{ jenis: KAT_TO_TYPE[l.kategori], lokasi: l.id, tanggal: day }} aria-label={`Pinjam ${l.nama}`}>
                      <Plus />
                    </Link>
                  </Button>
                </div>
                <div className="relative h-14 border-l">
                  {HOURS.slice(1, -1).map((h, i) => (
                    <span key={h} className="absolute inset-y-0 w-px bg-border/70" style={{ left: `${((i + 1) / (HOURS.length - 1)) * 100}%` }} />
                  ))}
                  {own.map((b) => {
                    const s = b.jamMulai ? timeToMinutes(b.jamMulai) : START
                    const e = b.jamSelesai ? timeToMinutes(b.jamSelesai) : END
                    const left = pct(s)
                    const width = Math.max(pct(e) - left, 1.5)
                    return (
                      <Tooltip key={b.id}>
                        <TooltipTrigger asChild>
                          <div
                            tabIndex={0}
                            className={cn(
                              'absolute inset-y-1.5 overflow-hidden rounded px-2 py-1 text-white shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring',
                              TYPE_META[b.type].bar,
                            )}
                            style={{ left: `${left}%`, width: `${width}%` }}
                          >
                            <p className="truncate font-mono text-[10px] opacity-90">{timeRange(b)}</p>
                            <p className="truncate text-xs font-medium">{b.kegiatan}</p>
                          </div>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="font-medium">{b.kegiatan}</p>
                          <p className="opacity-80">{timeRange(b)} · {b.peminjamNama}</p>
                          {b.nomorKamar && <p className="opacity-80">Kamar {b.nomorKamar.split('\n').join(', ')}</p>}
                        </TooltipContent>
                      </Tooltip>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function Agenda({ days, bookings }: { days: string[]; bookings: Booking[] }) {
  const withItems = days.map((d) => ({
    d,
    items: bookingsOn(d, bookings).sort((a, b) => (a.jamMulai ?? '00:00').localeCompare(b.jamMulai ?? '00:00')),
  }))
  if (withItems.every((x) => x.items.length === 0))
    return (
      <EmptyState icon={<CalendarX2 />} title="Tidak ada peminjaman pada rentang ini">
        Semua lokasi tersedia. Perluas rentang tanggal atau ubah kategori.
      </EmptyState>
    )
  return (
    <div className="space-y-6">
      {withItems.map(({ d, items }) => (
        <section key={d} className="grid gap-3 md:grid-cols-[12rem_1fr]">
          <h2 className="md:sticky md:top-20 md:self-start">
            <span className="block font-display text-lg font-bold">{formatDayMonth(d)}</span>
            <span className="text-sm font-normal text-muted-foreground capitalize">{formatLongDate(d).split(',')[0]}</span>
          </h2>
          {items.length === 0 ? (
            <p className="rounded-lg border border-dashed px-4 py-3 text-sm text-muted-foreground">Tidak ada peminjaman.</p>
          ) : (
            <ol className="divide-y rounded-lg border bg-card">
              {items.map((b) => (
                <li key={b.id} className="grid gap-x-4 gap-y-1 px-4 py-3 sm:grid-cols-[9.5rem_1fr_auto]">
                  <p className="font-mono text-sm tabular">{timeRange(b)}</p>
                  <div className="min-w-0">
                    <p className="font-medium">{b.kegiatan}</p>
                    <p className="text-sm text-muted-foreground">
                      {locationName(b.locationId)} · {b.peminjamNama} · {facultyName(b.fakultasId)}
                    </p>
                  </div>
                  <TypeBadge type={b.type} className="sm:self-start" />
                </li>
              ))}
            </ol>
          )}
        </section>
      ))}
    </div>
  )
}

function GoogleEmbed({ url }: { url: string }) {
  if (!url)
    return (
      <EmptyState icon={<CalendarDays />} title="Google Calendar belum diatur">
        <p>Tambahkan URL embed Google Calendar di Pengaturan agar kalender tampil di sini.</p>
        <Button variant="outline" size="sm" className="mt-4" asChild>
          <Link to="/pengaturan">
            <Settings2 /> Buka Pengaturan
          </Link>
        </Button>
      </EmptyState>
    )
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <iframe
        title="Google Calendar peminjaman"
        src={url}
        className="h-[42rem] w-full"
        referrerPolicy="no-referrer"
        sandbox="allow-scripts allow-same-origin allow-popups"
        loading="lazy"
      />
    </div>
  )
}
