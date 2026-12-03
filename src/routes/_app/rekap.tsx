import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { ExternalLink, FileText, Search, SearchX, Settings2 } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { EmptyState, PageHeader, StatusBadge, TypeBadge } from '@/components/simpr/common'
import {
  KATEGORI_LABEL,
  TYPE_META,
  bookingDetail,
  facultyName,
  jabatanName,
  locationName,
  timeRange,
} from '@/lib/booking-logic'
import { formatDateTimeWIB, formatMonthYear, formatShortDate } from '@/lib/dates'
import { locations } from '@/lib/fixtures'
import { useSimpr } from '@/lib/simpr-store'
import type { Booking, BookingType } from '@/lib/types'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/_app/rekap')({
  head: () => ({ meta: [{ title: 'Rekap & Spreadsheet · SIMPR' }] }),
  component: Rekap,
})

function matches(b: Booking, q: string) {
  if (!q) return true
  const hay = [b.kegiatan, b.peminjamNama, b.peminjamNim, b.noSurat, locationName(b.locationId), facultyName(b.fakultasId)]
    .join(' ')
    .toLowerCase()
  return hay.includes(q.toLowerCase())
}

function Rekap() {
  const { bookings, settings } = useSimpr()
  const [q, setQ] = useState('')
  const [jenis, setJenis] = useState<'semua' | BookingType>('semua')
  const [selected, setSelected] = useState<Booking | null>(null)

  const filtered = bookings
    .filter((b) => (jenis === 'semua' || b.type === jenis) && matches(b, q))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Rekap & arsip"
        title="Rekap Peminjaman"
        description="Tampilan ini identik dengan isi Spreadsheet 1 (rekap flat) dan Spreadsheet 2 (satu tab per lokasi). Database tetap menjadi sumber kebenaran."
        actions={
          <>
            <SpreadsheetButton label="Spreadsheet 1" url={settings.spreadsheet1Url} />
            <SpreadsheetButton label="Spreadsheet 2" url={settings.spreadsheet2Url} />
          </>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari kegiatan, peminjam, no. surat, lokasi…"
            className="pl-9"
            aria-label="Cari peminjaman"
          />
        </div>
        <Select value={jenis} onValueChange={(v) => setJenis(v as typeof jenis)}>
          <SelectTrigger className="w-full sm:w-48" aria-label="Filter jenis">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="semua">Semua jenis</SelectItem>
            {(Object.keys(TYPE_META) as BookingType[]).map((t) => (
              <SelectItem key={t} value={t}>
                {TYPE_META[t].short}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Tabs defaultValue="ss1">
        <TabsList variant="line" className="w-full justify-start border-b">
          <TabsTrigger value="ss1" className="flex-none px-3">
            Spreadsheet 1 · Rekap flat
          </TabsTrigger>
          <TabsTrigger value="ss2" className="flex-none px-3">
            Spreadsheet 2 · Per lokasi
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ss1" className="mt-4">
          <SS1Table rows={filtered} onSelect={setSelected} />
        </TabsContent>
        <TabsContent value="ss2" className="mt-4">
          <SS2View rows={filtered} onSelect={setSelected} />
        </TabsContent>
      </Tabs>

      <BookingDialog booking={selected} onClose={() => setSelected(null)} />
    </div>
  )
}

function SpreadsheetButton({ label, url }: { label: string; url: string }) {
  if (!url) {
    return (
      <Button variant="outline" asChild>
        <Link to="/pengaturan">
          <Settings2 /> Atur tautan {label}
        </Link>
      </Button>
    )
  }
  return (
    <Button variant="outline" asChild>
      <a href={url} target="_blank" rel="noopener noreferrer">
        <ExternalLink /> Buka {label}
      </a>
    </Button>
  )
}

function SS1Table({ rows, onSelect }: { rows: Booking[]; onSelect: (b: Booking) => void }) {
  if (rows.length === 0)
    return (
      <EmptyState icon={<SearchX />} title="Tidak ada data yang cocok">
        Ubah kata kunci atau filter jenis.
      </EmptyState>
    )
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className="overflow-x-auto">
        <Table className="text-[13px]">
          <TableHeader className="bg-muted/70">
            <TableRow>
              <TableHead className="w-10 text-center font-mono text-[11px]">#</TableHead>
              {['Tgl Input', 'Jenis', 'Nama / NIM', 'Jabatan TTD', 'Fakultas', 'Kegiatan', 'No Surat', 'Tgl Surat', 'Tgl Acara', 'Lokasi', 'Jam', 'Detail', 'Sumber', 'Status'].map((h) => (
                <TableHead key={h} className="text-xs whitespace-nowrap">
                  {h}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((b, i) => (
              <TableRow
                key={b.id}
                onClick={() => onSelect(b)}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect(b)}
                tabIndex={0}
                className={cn('cursor-pointer focus-visible:bg-accent focus-visible:outline-none', b.status === 'dibatalkan' && 'opacity-60')}
              >
                <TableCell className="text-center font-mono text-[11px] text-muted-foreground">{i + 1}</TableCell>
                <TableCell className="font-mono text-xs whitespace-nowrap">{formatDateTimeWIB(b.createdAt)}</TableCell>
                <TableCell><TypeBadge type={b.type} /></TableCell>
                <TableCell className="whitespace-nowrap">
                  {b.peminjamNama}
                  {b.peminjamNim && <span className="block font-mono text-[11px] text-muted-foreground">{b.peminjamNim}</span>}
                </TableCell>
                <TableCell className="whitespace-nowrap">{jabatanName(b.jabatanId)}</TableCell>
                <TableCell className="max-w-48 truncate">{facultyName(b.fakultasId)}</TableCell>
                <TableCell className="max-w-64 truncate font-medium">{b.kegiatan}</TableCell>
                <TableCell className="font-mono text-xs whitespace-nowrap">{b.noSurat}</TableCell>
                <TableCell className="font-mono text-xs">{formatShortDate(b.tglSurat)}</TableCell>
                <TableCell className="font-mono text-xs whitespace-nowrap">
                  {formatShortDate(b.tglMulai)}
                  {b.tglSelesai !== b.tglMulai && ` – ${formatShortDate(b.tglSelesai)}`}
                </TableCell>
                <TableCell className="whitespace-nowrap">{locationName(b.locationId)}</TableCell>
                <TableCell className="font-mono text-xs whitespace-nowrap">{timeRange(b)}</TableCell>
                <TableCell className="max-w-56 truncate text-muted-foreground">{bookingDetail(b) || '—'}</TableCell>
                <TableCell className="font-mono text-[11px] uppercase">{b.source}</TableCell>
                <TableCell><StatusBadge status={b.status} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="border-t px-4 py-2.5 font-mono text-[11px] text-muted-foreground">
        {rows.length} baris · satu baris = satu transaksi
      </p>
    </div>
  )
}

function SS2View({ rows, onSelect }: { rows: Booking[]; onSelect: (b: Booking) => void }) {
  const [tab, setTab] = useState<string>('_INDEX')
  const counts = new Map<string, number>()
  rows.forEach((b) => counts.set(b.locationId, (counts.get(b.locationId) ?? 0) + 1))

  const locRows = rows
    .filter((b) => b.locationId === tab)
    .sort((a, b) => a.tglMulai.localeCompare(b.tglMulai) || (a.jamMulai ?? '').localeCompare(b.jamMulai ?? ''))
  const months = new Map<string, Booking[]>()
  locRows.forEach((b) => {
    const k = b.tglMulai.slice(0, 7)
    months.set(k, [...(months.get(k) ?? []), b])
  })

  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className="min-h-80">
        {tab === '_INDEX' ? (
          <Table className="text-[13px]">
            <TableHeader className="bg-muted/70">
              <TableRow>
                <TableHead className="w-10 text-center font-mono text-[11px]">#</TableHead>
                <TableHead className="text-xs">Lokasi</TableHead>
                <TableHead className="text-xs">Kategori</TableHead>
                <TableHead className="text-right text-xs">Jumlah peminjaman</TableHead>
                <TableHead className="text-xs">Tab</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {locations.map((l, i) => (
                <TableRow key={l.id}>
                  <TableCell className="text-center font-mono text-[11px] text-muted-foreground">{i + 1}</TableCell>
                  <TableCell className="font-medium">{l.nama}</TableCell>
                  <TableCell className="text-muted-foreground">{KATEGORI_LABEL[l.kategori]}</TableCell>
                  <TableCell className="text-right font-mono tabular">{counts.get(l.id) ?? 0}</TableCell>
                  <TableCell>
                    <button type="button" onClick={() => setTab(l.id)} className="text-sm text-primary underline underline-offset-2 hover:text-primary/80">
                      Buka tab →
                    </button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : locRows.length === 0 ? (
          <div className="p-6">
            <EmptyState icon={<FileText />} title={`Belum ada peminjaman di ${locationName(tab)}`}>
              Tab ini tetap ada dan akan terisi otomatis saat peminjaman baru disimpan.
            </EmptyState>
          </div>
        ) : (
          <Table className="text-[13px]">
            <TableHeader className="bg-muted/70">
              <TableRow>
                {['Nama / NIM', 'Tanggal', 'Jam Mulai', 'Jam Selesai', 'Fakultas', 'Kegiatan'].map((h) => (
                  <TableHead key={h} className="text-xs whitespace-nowrap">{h}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...months.entries()].map(([month, list]) => (
                <MonthSection key={month} month={month} list={list} onSelect={onSelect} />
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Spreadsheet-style tab strip */}
      <div className="flex gap-px overflow-x-auto border-t bg-muted/70 px-2 pt-1" role="tablist" aria-label="Tab Spreadsheet 2">
        {[{ id: '_INDEX', nama: '_INDEX' }, ...locations].map((l) => (
          <button
            key={l.id}
            role="tab"
            aria-selected={tab === l.id}
            onClick={() => setTab(l.id)}
            className={cn(
              'shrink-0 rounded-b-md px-3 py-2 text-xs whitespace-nowrap transition-colors motion-reduce:transition-none',
              tab === l.id
                ? 'bg-card font-semibold text-foreground shadow-[0_2px_0_0_var(--gh)_inset]'
                : 'text-muted-foreground hover:bg-card/60 hover:text-foreground',
              l.id === '_INDEX' && 'font-mono',
            )}
          >
            {l.nama}
            {l.id !== '_INDEX' && counts.get(l.id) ? (
              <span className="ml-1.5 font-mono text-[10px] text-muted-foreground">{counts.get(l.id)}</span>
            ) : null}
          </button>
        ))}
      </div>
    </div>
  )
}

function MonthSection({ month, list, onSelect }: { month: string; list: Booking[]; onSelect: (b: Booking) => void }) {
  return (
    <>
      <TableRow className="bg-gh/8 hover:bg-gh/8">
        <TableCell colSpan={6} className="py-2 font-display text-sm font-bold tracking-wide text-gh uppercase">
          {formatMonthYear(`${month}-01`)}
        </TableCell>
      </TableRow>
      {list.map((b) => (
        <TableRow
          key={b.id}
          onClick={() => onSelect(b)}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect(b)}
          tabIndex={0}
          className={cn('cursor-pointer focus-visible:bg-accent focus-visible:outline-none', b.status === 'dibatalkan' && 'opacity-60 line-through')}
        >
          <TableCell className="whitespace-nowrap">
            {b.peminjamNama}
            {b.peminjamNim && <span className="ml-2 font-mono text-[11px] text-muted-foreground">{b.peminjamNim}</span>}
          </TableCell>
          <TableCell className="font-mono text-xs whitespace-nowrap">
            {formatShortDate(b.tglMulai)}
            {b.tglSelesai !== b.tglMulai && ` – ${formatShortDate(b.tglSelesai)}`}
          </TableCell>
          <TableCell className="font-mono text-xs">{b.jamMulai ?? '—'}</TableCell>
          <TableCell className="font-mono text-xs">{b.jamSelesai ?? '—'}</TableCell>
          <TableCell className="max-w-56 truncate">{facultyName(b.fakultasId)}</TableCell>
          <TableCell className="font-medium">{b.kegiatan}</TableCell>
        </TableRow>
      ))}
    </>
  )
}

function BookingDialog({ booking, onClose }: { booking: Booking | null; onClose: () => void }) {
  const { cancelBooking } = useSimpr()
  const [confirming, setConfirming] = useState(false)
  const b = booking

  const close = () => {
    setConfirming(false)
    onClose()
  }

  return (
    <Dialog open={!!b} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        {b && (
          <>
            <DialogHeader>
              <div className="flex items-center gap-2">
                <TypeBadge type={b.type} />
                <StatusBadge status={b.status} />
              </div>
              <DialogTitle className="pt-2 font-display text-xl">{b.kegiatan}</DialogTitle>
              <DialogDescription>
                {locationName(b.locationId)} · {formatShortDate(b.tglMulai)}
                {b.tglSelesai !== b.tglMulai && ` – ${formatShortDate(b.tglSelesai)}`} · {timeRange(b)}
              </DialogDescription>
            </DialogHeader>

            <dl className="grid grid-cols-[8.5rem_1fr] gap-x-4 gap-y-2.5 border-y py-4 text-sm">
              <Row k="Peminjam" v={`${b.peminjamNama}${b.peminjamNim ? ` (${b.peminjamNim})` : ''}`} />
              <Row k="Jabatan TTD" v={jabatanName(b.jabatanId)} />
              <Row k="Fakultas" v={facultyName(b.fakultasId)} />
              <Row k="No. surat" v={<span className="font-mono">{b.noSurat}</span>} />
              <Row k="Tgl surat" v={formatShortDate(b.tglSurat)} />
              {b.items && <Row k="Detail sarpras" v={b.items.map((i) => `${i.nama} × ${i.qty}`).join(', ')} />}
              {b.nomorKamar && <Row k="Nomor kamar" v={b.nomorKamar.split('\n').join(', ')} />}
              {b.acara && <Row k="Acara" v={b.acara} />}
              {b.pemakai && <Row k="Pemakai" v={b.pemakai} />}
              {b.keterangan && <Row k="Keterangan" v={b.keterangan} />}
              {b.detailWaktu && <Row k="Detail waktu" v={b.detailWaktu} />}
              {b.catatan && <Row k="Catatan" v={b.catatan} />}
              <Row k="Sumber" v={b.source === 'pdf' ? 'Ekstraksi PDF surat' : 'Input manual'} />
              <Row k="Diinput" v={`${formatDateTimeWIB(b.createdAt)} oleh ${b.createdBy}`} />
            </dl>

            <div className="flex items-center gap-2 rounded-md bg-muted/60 px-3 py-2.5 text-xs text-muted-foreground">
              <FileText className="size-4" />
              {b.source === 'pdf'
                ? 'Arsip surat PDF asli tersedia setelah modul arsip aktif.'
                : 'Input manual — tidak ada arsip PDF terlampir.'}
            </div>

            <DialogFooter>
              {b.status === 'aktif' &&
                (confirming ? (
                  <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
                    <p className="text-sm text-konflik sm:mr-auto">Batalkan peminjaman ini? Data tetap tersimpan di arsip.</p>
                    <Button variant="outline" onClick={() => setConfirming(false)}>Tidak</Button>
                    <Button
                      variant="destructive"
                      onClick={() => {
                        cancelBooking(b.id)
                        toast.success('Peminjaman dibatalkan', { description: 'Status diperbarui dan antrean sinkron dibuat.' })
                        close()
                      }}
                    >
                      Ya, batalkan
                    </Button>
                  </div>
                ) : (
                  <Button variant="outline" className="text-konflik" onClick={() => setConfirming(true)}>
                    Batalkan peminjaman
                  </Button>
                ))}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{k}</dt>
      <dd>{v}</dd>
    </>
  )
}
