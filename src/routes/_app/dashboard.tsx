import { Link, createFileRoute } from '@tanstack/react-router'
import {
  ArrowUpRight,
  CalendarClock,
  CircleAlert,
  CircleCheck,
  ClipboardPlus,
  ExternalLink,
  History,
  Loader2,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { EmptyState, PageHeader, TypeBadge } from '@/components/simpr/common'
import {
  bookingsOn,
  facultyName,
  locationName,
  locationsFor,
  timeRange,
} from '@/lib/booking-logic'
import { formatDateTimeWIB, formatMonthYear } from '@/lib/dates'
import { useSimpr } from '@/lib/simpr-store'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/_app/dashboard')({
  head: () => ({ meta: [{ title: 'Dashboard · SIMPR' }] }),
  component: Dashboard,
})

function Dashboard() {
  const { bookings, today, audit, syncJobs, settings, session } = useSimpr()
  const todays = bookingsOn(today, bookings).sort((a, b) =>
    (a.jamMulai ?? '00:00').localeCompare(b.jamMulai ?? '00:00'),
  )
  const month = today.slice(0, 7)
  const thisMonth = bookings.filter((b) => b.status !== 'dibatalkan' && b.tglMulai.startsWith(month))
  const rooms = locationsFor('ruangan')
  const roomsUsed = new Set(todays.filter((b) => b.type === 'ruangan').map((b) => b.locationId))
  const sarprasToday = todays.filter((b) => b.type === 'sarpras')
  const ghRooms = todays
    .filter((b) => b.type === 'guest_house')
    .reduce((n, b) => n + (b.nomorKamar ?? '').split('\n').filter(Boolean).length, 0)
  const failed = syncJobs.filter((j) => j.status === 'failed').length
  const pending = syncJobs.filter((j) => j.status === 'pending').length

  const stats = [
    { label: `Peminjaman ${formatMonthYear(today)}`, value: thisMonth.length, sub: `${bookings.filter((b) => b.status === 'aktif').length} berstatus aktif`, accent: 'bg-primary' },
    { label: 'Ruangan terpakai hari ini', value: `${roomsUsed.size}/${rooms.length}`, sub: `${rooms.length - roomsUsed.size} ruangan masih kosong`, accent: 'bg-ruangan' },
    { label: 'Sarpras dipinjam hari ini', value: sarprasToday.length, sub: `${sarprasToday.reduce((n, b) => n + (b.items ?? []).reduce((s, i) => s + i.qty, 0), 0)} unit barang keluar`, accent: 'bg-sarpras' },
    { label: 'Kamar guest house terisi', value: ghRooms, sub: 'Wisma Melati & Wisma Cendana', accent: 'bg-gh' },
  ]

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Ringkasan hari ini"
        title={`Selamat datang, ${session?.nama.split(' ')[0] ?? 'Admin'}`}
        description="Pantau penggunaan aset kampus, agenda hari ini, dan status sinkronisasi ke Spreadsheet dan kalender."
        actions={
          <Button asChild>
            <Link to="/peminjaman">
              <ClipboardPlus /> Input peminjaman
            </Link>
          </Button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Statistik">
        {stats.map((s, i) => (
          <div
            key={s.label}
            className="relative overflow-hidden rounded-lg border bg-card p-5 animate-in fade-in slide-in-from-bottom-2 duration-500 motion-reduce:animate-none"
            style={{ animationDelay: `${i * 70}ms`, animationFillMode: 'both' }}
          >
            <span className={cn('absolute inset-x-0 top-0 h-1', s.accent)} />
            <p className="text-xs font-medium text-muted-foreground">{s.label}</p>
            <p className="mt-3 font-display text-4xl font-bold tracking-tight tabular">{s.value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{s.sub}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section className="rounded-lg border bg-card">
          <div className="flex items-center justify-between border-b px-5 py-4">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <CalendarClock className="size-5 text-primary" /> Agenda hari ini
            </h2>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/kalender">
                Kalender <ArrowUpRight />
              </Link>
            </Button>
          </div>
          {todays.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={<CalendarClock />} title="Belum ada peminjaman hari ini">
                Semua ruangan, tempat, dan guest house tersedia.
              </EmptyState>
            </div>
          ) : (
            <ol className="divide-y">
              {todays.map((b) => (
                <li key={b.id} className="grid grid-cols-[6.5rem_1fr] gap-4 px-5 py-4 sm:grid-cols-[8rem_1fr_auto]">
                  <p className="font-mono text-sm tabular">
                    {b.jamMulai ? (
                      <>
                        {b.jamMulai}
                        <span className="block text-xs text-muted-foreground">s.d {b.jamSelesai}</span>
                      </>
                    ) : (
                      <span className="text-xs text-muted-foreground">{timeRange(b)}</span>
                    )}
                  </p>
                  <div className="min-w-0">
                    <p className="font-medium leading-snug">{b.kegiatan}</p>
                    <p className="mt-0.5 truncate text-sm text-muted-foreground">
                      {locationName(b.locationId)} · {b.peminjamNama} · {facultyName(b.fakultasId)}
                    </p>
                  </div>
                  <TypeBadge type={b.type} className="col-start-2 sm:col-start-auto sm:self-start" />
                </li>
              ))}
            </ol>
          )}
        </section>

        <div className="space-y-6">
          <section className="rounded-lg border bg-card p-5">
            <h2 className="text-lg font-bold">Spreadsheet rekap</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Setiap peminjaman yang disimpan otomatis tercermin ke dua Spreadsheet.
            </p>
            <div className="mt-4 space-y-2">
              <SheetLink
                title="Spreadsheet 1"
                sub="Rekap flat · satu baris per transaksi"
                url={settings.spreadsheet1Url}
              />
              <SheetLink
                title="Spreadsheet 2"
                sub="Per ruangan · satu tab per lokasi"
                url={settings.spreadsheet2Url}
              />
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs">
              {failed > 0 ? (
                <span className="flex items-center gap-1.5 text-konflik">
                  <CircleAlert className="size-3.5" /> {failed} sinkronisasi gagal —{' '}
                  <Link to="/pengaturan" className="underline underline-offset-2">
                    coba ulang
                  </Link>
                </span>
              ) : pending > 0 ? (
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" /> {pending} antrean sedang disinkronkan
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-gh">
                  <CircleCheck className="size-3.5" /> Semua data tersinkron
                </span>
              )}
            </div>
          </section>

          <section className="rounded-lg border bg-card p-5">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <History className="size-5 text-primary" /> Aktivitas terbaru
            </h2>
            <ol className="mt-4 space-y-4 border-l pl-4">
              {audit.slice(0, 5).map((a) => (
                <li key={a.id} className="relative">
                  <span className="absolute top-1.5 -left-[21px] size-2 rounded-full bg-primary ring-4 ring-card" />
                  <p className="text-sm leading-snug">{a.detail}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                    {a.action} · {formatDateTimeWIB(a.at)}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  )
}

function SheetLink({ title, sub, url }: { title: string; sub: string; url: string }) {
  const inner = (
    <>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-gh/12 font-mono text-xs font-bold text-gh">
        {title.slice(-1)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{title}</span>
        <span className="block truncate text-xs text-muted-foreground">{url ? sub : 'Tautan belum diatur'}</span>
      </span>
      <ExternalLink className="size-4 text-muted-foreground" />
    </>
  )
  const cls =
    'flex items-center gap-3 rounded-md border px-3 py-2.5 transition-colors hover:bg-muted motion-reduce:transition-none'
  return url ? (
    <a href={url} target="_blank" rel="noopener noreferrer" className={cls}>
      {inner}
    </a>
  ) : (
    <Link to="/pengaturan" className={cls}>
      {inner}
    </Link>
  )
}
