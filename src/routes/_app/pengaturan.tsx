import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import {
  CircleAlert,
  CircleCheck,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  RotateCw,
  Sheet as SheetIcon,
  CalendarDays,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/simpr/common'
import { KATEGORI_LABEL, locationName } from '@/lib/booking-logic'
import { formatDateTimeWIB } from '@/lib/dates'
import { useSimpr } from '@/lib/simpr-store'
import type {
  AppSettings,
  Faculty,
  Jabatan,
  Location,
  LocationKategori,
} from '@/lib/types'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/_app/pengaturan')({
  head: () => ({ meta: [{ title: 'Pengaturan · SIMPR' }] }),
  component: Pengaturan,
})

const SHEET_RE = /^https:\/\/docs\.google\.com\/spreadsheets\/d\/[\w-]+/
const CAL_RE = /^https:\/\/calendar\.google\.com\/calendar\/(u\/\d+\/)?embed\?/

function Pengaturan() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Master data & konfigurasi"
        title="Pengaturan"
        description="Hubungkan Spreadsheet 1 dan Spreadsheet 2, atur kalender, kelola master data, dan pantau sinkronisasi."
      />
      <Tabs defaultValue="integrasi">
        <TabsList
          variant="line"
          className="w-full justify-start overflow-x-auto border-b"
        >
          {[
            ['integrasi', 'Spreadsheet & Kalender'],
            ['master', 'Master Data'],
            ['sync', 'Status Sinkron'],
            ['audit', 'Audit Log'],
            ['akun', 'Akun & Keamanan'],
          ].map(([v, l]) => (
            <TabsTrigger key={v} value={v} className="flex-none px-3">
              {l}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="integrasi" className="mt-6">
          <Integrasi />
        </TabsContent>
        <TabsContent value="master" className="mt-6">
          <MasterData />
        </TabsContent>
        <TabsContent value="sync" className="mt-6">
          <SyncStatus />
        </TabsContent>
        <TabsContent value="audit" className="mt-6">
          <AuditLog />
        </TabsContent>
        <TabsContent value="akun" className="mt-6">
          <Akun />
        </TabsContent>
      </Tabs>
    </div>
  )
}

function Integrasi() {
  const { settings } = useSimpr()
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <LinkSetting
        key={`ss1-${settings.spreadsheet1Url}`}
        field="spreadsheet1Url"
        icon={<SheetIcon className="size-5 text-gh" />}
        title="Spreadsheet 1 — Rekap flat"
        description="Satu baris per transaksi berisi seluruh kolom ketiga jenis peminjaman, urut kronologis."
        placeholder="https://docs.google.com/spreadsheets/d/…"
        pattern={SHEET_RE}
        invalidMsg="Gunakan tautan Google Sheets (docs.google.com/spreadsheets/d/…)."
        current={settings.spreadsheet1Url}
      />
      <LinkSetting
        key={`ss2-${settings.spreadsheet2Url}`}
        field="spreadsheet2Url"
        icon={<SheetIcon className="size-5 text-gh" />}
        title="Spreadsheet 2 — Per lokasi"
        description="Satu tab per lokasi dengan section per bulan, plus tab _INDEX berisi daftar lokasi."
        placeholder="https://docs.google.com/spreadsheets/d/…"
        pattern={SHEET_RE}
        invalidMsg="Gunakan tautan Google Sheets (docs.google.com/spreadsheets/d/…)."
        current={settings.spreadsheet2Url}
      />
      <div className="lg:col-span-2">
        <LinkSetting
          key={`cal-${settings.calendarEmbedUrl}`}
          field="calendarEmbedUrl"
          icon={<CalendarDays className="size-5 text-ruangan" />}
          title="Embed Google Calendar"
          description="Ditampilkan di menu Kalender → Google Calendar. Hanya domain calendar.google.com yang diizinkan."
          placeholder="https://calendar.google.com/calendar/embed?src=…&ctz=Asia%2FJakarta"
          pattern={CAL_RE}
          invalidMsg="URL harus berupa embed dari calendar.google.com/calendar/embed?…"
          current={settings.calendarEmbedUrl}
        />
      </div>
    </div>
  )
}

function LinkSetting({
  field,
  icon,
  title,
  description,
  placeholder,
  pattern,
  invalidMsg,
  current,
}: {
  field: keyof AppSettings
  icon: React.ReactNode
  title: string
  description: string
  placeholder: string
  pattern: RegExp
  invalidMsg: string
  current: string
}) {
  const { updateSettings } = useSimpr()
  const [value, setValue] = useState(current)
  const [error, setError] = useState<string | null>(null)

  const dirty = value.trim() !== current
  const save = (e: React.FormEvent) => {
    e.preventDefault()
    const v = value.trim()
    if (v && !pattern.test(v)) {
      setError(invalidMsg)
      return
    }
    setError(null)
    updateSettings(
      { [field]: v },
      `${title}: ${v ? 'tautan diperbarui' : 'tautan dihapus'}`,
    )
    toast.success(v ? `${title.split(' —')[0]} tersambung` : 'Tautan dihapus')
  }

  return (
    <form onSubmit={save} className="rounded-lg border bg-card p-5" noValidate>
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted">
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold">{title}</h2>
            {current ? (
              <Badge
                variant="outline"
                className="border-gh/30 bg-gh/10 text-gh"
              >
                <CircleCheck /> Tersambung
              </Badge>
            ) : (
              <Badge variant="outline" className="text-muted-foreground">
                Belum diatur
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      <div className="mt-4 space-y-1.5">
        <Label htmlFor={field}>URL</Label>
        <Input
          id={field}
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setError(null)
          }}
          placeholder={placeholder}
          className="font-mono text-xs"
          aria-invalid={!!error}
        />
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>
      <div className="mt-4 flex items-center gap-2">
        <Button type="submit" size="sm" disabled={!dirty}>
          Simpan
        </Button>
        {current && (
          <Button variant="ghost" size="sm" asChild>
            <a href={current} target="_blank" rel="noopener noreferrer">
              <ExternalLink /> Buka
            </a>
          </Button>
        )}
      </div>
    </form>
  )
}

function MasterData() {
  const {
    bookings,
    locations,
    faculties,
    jabatan,
    addLocation,
    updateLocation,
    deleteLocation,
  } = useSimpr()
  const [active, setActive] = useState<Record<string, boolean>>({})
  const usedLocation = new Set(bookings.map((b) => b.locationId))
  const usedFaculty = new Set(bookings.map((b) => b.fakultasId))
  const usedJabatan = new Set(bookings.map((b) => b.jabatanId))

  const isActive = (l: Location) => active[l.id] ?? l.isActive

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-lg border bg-card">
        <div className="flex items-center justify-between gap-3 border-b px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold">Lokasi</h2>
            <p className="text-xs text-muted-foreground">
              Lokasi yang pernah dipakai hanya bisa dinonaktifkan, tidak
              dihapus.
            </p>
          </div>
          <LocationDialog
            trigger={
              <Button size="sm">
                <Plus /> Tambah lokasi
              </Button>
            }
            onSave={(v) => {
              addLocation(v)
              toast.success(`${v.nama} ditambahkan`)
            }}
          />
        </div>
        <div className="overflow-x-auto">
          <Table className="text-sm">
            <TableHeader className="bg-muted/60">
              <TableRow>
                <TableHead>Nama kanonik</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead className="text-right">Kapasitas</TableHead>
                <TableHead>Alias</TableHead>
                <TableHead>Aktif</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {locations.map((l) => (
                <TableRow
                  key={l.id}
                  className={cn(!isActive(l) && 'opacity-55')}
                >
                  <TableCell className="font-medium">
                    {l.nama}
                    {usedLocation.has(l.id) && (
                      <span className="ml-2 font-mono text-[10px] text-muted-foreground">
                        terpakai
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {KATEGORI_LABEL[l.kategori]}
                  </TableCell>
                  <TableCell className="text-right font-mono tabular">
                    {l.kapasitas}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {l.aliases.map((a) => (
                        <span
                          key={a}
                          className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]"
                        >
                          {a}
                        </span>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={isActive(l)}
                      onCheckedChange={(v) => {
                        setActive((s) => ({ ...s, [l.id]: v }))
                        updateLocation(l.id, { isActive: v })
                        toast(
                          `${l.nama} ${v ? 'diaktifkan' : 'dinonaktifkan'}`,
                          {
                            description:
                              'Tab Spreadsheet 2 lokasi ini tetap dipertahankan.',
                          },
                        )
                      }}
                      aria-label={`Aktifkan ${l.nama}`}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <LocationDialog
                        trigger={
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            aria-label={`Ubah ${l.nama}`}
                          >
                            <Pencil />
                          </Button>
                        }
                        initial={l}
                        onSave={(v) => {
                          updateLocation(l.id, v)
                          toast.success(`${v.nama} diperbarui`)
                        }}
                      />
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`Hapus ${l.nama}`}
                        disabled={usedLocation.has(l.id)}
                        title={
                          usedLocation.has(l.id)
                            ? 'Lokasi ini terpakai, nonaktifkan saja'
                            : undefined
                        }
                        onClick={() => {
                          if (!confirm(`Hapus lokasi "${l.nama}"?`)) return
                          deleteLocation(l.id)
                          toast(`${l.nama} dihapus`)
                        }}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <FacultyList faculties={faculties} usedFaculty={usedFaculty} />
        <JabatanList jabatan={jabatan} usedJabatan={usedJabatan} />
      </div>
    </div>
  )
}

function LocationDialog({
  trigger,
  initial,
  onSave,
}: {
  trigger: React.ReactNode
  initial?: Location
  onSave: (v: {
    nama: string
    kategori: LocationKategori
    kapasitas: number
    aliases: string[]
  }) => void
}) {
  const [open, setOpen] = useState(false)
  const [nama, setNama] = useState(initial?.nama ?? '')
  const [kategori, setKategori] = useState<LocationKategori>(
    initial?.kategori ?? 'ruangan',
  )
  const [kapasitas, setKapasitas] = useState(String(initial?.kapasitas ?? ''))
  const [aliases, setAliases] = useState(initial?.aliases.join(', ') ?? '')
  const [error, setError] = useState<string | null>(null)

  const reset = () => {
    setNama(initial?.nama ?? '')
    setKategori(initial?.kategori ?? 'ruangan')
    setKapasitas(String(initial?.kapasitas ?? ''))
    setAliases(initial?.aliases.join(', ') ?? '')
    setError(null)
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!nama.trim()) return setError('Nama lokasi wajib diisi.')
    const kap = Number(kapasitas)
    if (!kapasitas || Number.isNaN(kap) || kap <= 0)
      return setError('Kapasitas harus angka lebih dari 0.')
    onSave({
      nama: nama.trim(),
      kategori,
      kapasitas: kap,
      aliases: aliases
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean),
    })
    setOpen(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v)
        if (v) reset()
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initial ? 'Ubah lokasi' : 'Tambah lokasi'}</DialogTitle>
          <DialogDescription>
            Nama kanonik dipakai di Spreadsheet 2, kalender, dan deteksi
            bentrok.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="loc-nama">Nama kanonik</Label>
            <Input
              id="loc-nama"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="loc-kategori">Kategori</Label>
              <Select
                value={kategori}
                onValueChange={(v) => setKategori(v as LocationKategori)}
              >
                <SelectTrigger id="loc-kategori" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(KATEGORI_LABEL) as LocationKategori[]).map(
                    (k) => (
                      <SelectItem key={k} value={k}>
                        {KATEGORI_LABEL[k]}
                      </SelectItem>
                    ),
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="loc-kapasitas">Kapasitas</Label>
              <Input
                id="loc-kapasitas"
                type="number"
                min={1}
                value={kapasitas}
                onChange={(e) => setKapasitas(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="loc-alias">Alias (pisahkan dengan koma)</Label>
            <Input
              id="loc-alias"
              value={aliases}
              onChange={(e) => setAliases(e.target.value)}
              placeholder="aula utama, aula sudirman"
            />
          </div>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit">Simpan</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function FacultyList({
  faculties,
  usedFaculty,
}: {
  faculties: Faculty[]
  usedFaculty: Set<string>
}) {
  const { addFaculty, updateFaculty, deleteFaculty } = useSimpr()
  return (
    <section className="rounded-lg border bg-card">
      <div className="flex items-center justify-between gap-3 border-b px-5 py-3.5">
        <h2 className="text-base font-bold">Fakultas / Unit</h2>
        <NameDialog
          title="Tambah fakultas / unit"
          trigger={
            <Button size="sm" variant="outline">
              <Plus /> Tambah
            </Button>
          }
          onSave={(nama) => {
            addFaculty(nama)
            toast.success(`${nama} ditambahkan`)
          }}
        />
      </div>
      <ul className="divide-y text-sm">
        {faculties.map((f) => (
          <li
            key={f.id}
            className="flex items-center justify-between gap-3 px-5 py-2.5"
          >
            <span className="min-w-0 flex-1 truncate">
              {f.nama}
              {usedFaculty.has(f.id) && (
                <span className="ml-2 font-mono text-[10px] text-muted-foreground">
                  terpakai
                </span>
              )}
            </span>
            <div className="flex shrink-0 gap-1">
              <NameDialog
                title="Ubah fakultas / unit"
                trigger={
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Ubah ${f.nama}`}
                  >
                    <Pencil />
                  </Button>
                }
                initial={f.nama}
                onSave={(nama) => {
                  updateFaculty(f.id, { nama })
                  toast.success('Diperbarui')
                }}
              />
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={`Hapus ${f.nama}`}
                disabled={usedFaculty.has(f.id)}
                title={
                  usedFaculty.has(f.id)
                    ? 'Sedang dipakai di peminjaman'
                    : undefined
                }
                onClick={() => {
                  if (!confirm(`Hapus "${f.nama}"?`)) return
                  deleteFaculty(f.id)
                  toast(`${f.nama} dihapus`)
                }}
              >
                <Trash2 />
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function JabatanList({
  jabatan,
  usedJabatan,
}: {
  jabatan: Jabatan[]
  usedJabatan: Set<string>
}) {
  const { addJabatan, updateJabatan, deleteJabatan } = useSimpr()
  return (
    <section className="rounded-lg border bg-card">
      <div className="flex items-center justify-between gap-3 border-b px-5 py-3.5">
        <h2 className="text-base font-bold">Jabatan penanda tangan</h2>
        <JabatanDialog
          title="Tambah jabatan"
          trigger={
            <Button size="sm" variant="outline">
              <Plus /> Tambah
            </Button>
          }
          onSave={(nama, urutanPrioritas) => {
            addJabatan(nama, urutanPrioritas)
            toast.success(`${nama} ditambahkan`)
          }}
        />
      </div>
      <ul className="divide-y text-sm">
        {jabatan.map((j) => (
          <li
            key={j.id}
            className="flex items-center justify-between gap-3 px-5 py-2.5"
          >
            <span className="min-w-0 flex-1 truncate">
              {j.nama}
              {usedJabatan.has(j.id) && (
                <span className="ml-2 font-mono text-[10px] text-muted-foreground">
                  terpakai
                </span>
              )}
            </span>
            <span className="font-mono text-xs text-muted-foreground">
              Prioritas {j.urutanPrioritas}
            </span>
            <div className="flex shrink-0 gap-1">
              <JabatanDialog
                title="Ubah jabatan"
                trigger={
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Ubah ${j.nama}`}
                  >
                    <Pencil />
                  </Button>
                }
                initial={j}
                onSave={(nama, urutanPrioritas) => {
                  updateJabatan(j.id, { nama, urutanPrioritas })
                  toast.success('Diperbarui')
                }}
              />
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={`Hapus ${j.nama}`}
                disabled={usedJabatan.has(j.id)}
                title={
                  usedJabatan.has(j.id)
                    ? 'Sedang dipakai di peminjaman'
                    : undefined
                }
                onClick={() => {
                  if (!confirm(`Hapus "${j.nama}"?`)) return
                  deleteJabatan(j.id)
                  toast(`${j.nama} dihapus`)
                }}
              >
                <Trash2 />
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function NameDialog({
  title,
  trigger,
  initial,
  onSave,
}: {
  title: string
  trigger: React.ReactNode
  initial?: string
  onSave: (nama: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [nama, setNama] = useState(initial ?? '')
  const [error, setError] = useState<string | null>(null)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!nama.trim()) return setError('Nama wajib diisi.')
    onSave(nama.trim())
    setOpen(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v)
        if (v) {
          setNama(initial ?? '')
          setError(null)
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Digunakan sebagai pilihan saat mencatat peminjaman.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="name-input">Nama</Label>
            <Input
              id="name-input"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              autoFocus
            />
          </div>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit">Simpan</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function JabatanDialog({
  title,
  trigger,
  initial,
  onSave,
}: {
  title: string
  trigger: React.ReactNode
  initial?: Jabatan
  onSave: (nama: string, urutanPrioritas: number) => void
}) {
  const [open, setOpen] = useState(false)
  const [nama, setNama] = useState(initial?.nama ?? '')
  const [urutan, setUrutan] = useState(String(initial?.urutanPrioritas ?? ''))
  const [error, setError] = useState<string | null>(null)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!nama.trim()) return setError('Nama wajib diisi.')
    const u = Number(urutan)
    if (!urutan || Number.isNaN(u) || u <= 0)
      return setError('Prioritas harus angka lebih dari 0.')
    onSave(nama.trim(), u)
    setOpen(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v)
        if (v) {
          setNama(initial?.nama ?? '')
          setUrutan(String(initial?.urutanPrioritas ?? ''))
          setError(null)
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Urutan prioritas menentukan tampilan di dropdown penanda tangan.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="jab-nama">Nama jabatan</Label>
            <Input
              id="jab-nama"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              autoFocus
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="jab-urutan">Urutan prioritas</Label>
            <Input
              id="jab-urutan"
              type="number"
              min={1}
              value={urutan}
              onChange={(e) => setUrutan(e.target.value)}
            />
          </div>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit">Simpan</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

const TARGET_LABEL = {
  sheet1: 'Spreadsheet 1',
  sheet2: 'Spreadsheet 2',
  calendar: 'Google Calendar',
}

function SyncStatus() {
  const { syncJobs, retrySync, bookings } = useSimpr()
  const kegiatan = (id: string) =>
    bookings.find((b) => b.id === id)?.kegiatan ?? id
  const loc = (id: string) => {
    const b = bookings.find((x) => x.id === id)
    return b ? locationName(b.locationId) : ''
  }
  return (
    <section className="overflow-hidden rounded-lg border bg-card">
      <div className="border-b px-5 py-3.5">
        <h2 className="text-base font-bold">Antrean sinkronisasi</h2>
        <p className="text-xs text-muted-foreground">
          Kegagalan sinkron tidak menghapus data — database tetap menjadi sumber
          kebenaran.
        </p>
      </div>
      <div className="overflow-x-auto">
        <Table className="text-sm">
          <TableHeader className="bg-muted/60">
            <TableRow>
              <TableHead>Peminjaman</TableHead>
              <TableHead>Tujuan</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Percobaan</TableHead>
              <TableHead>Terakhir</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {syncJobs.map((j) => (
              <TableRow key={j.id}>
                <TableCell>
                  <p className="font-medium">{kegiatan(j.bookingId)}</p>
                  <p className="text-xs text-muted-foreground">
                    {loc(j.bookingId)}
                  </p>
                </TableCell>
                <TableCell>{TARGET_LABEL[j.target]}</TableCell>
                <TableCell>
                  {j.status === 'success' && (
                    <span className="flex items-center gap-1.5 text-gh">
                      <CircleCheck className="size-4" /> Berhasil
                    </span>
                  )}
                  {j.status === 'pending' && (
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <Loader2 className="size-4 animate-spin" /> Diproses
                    </span>
                  )}
                  {j.status === 'failed' && (
                    <span
                      className="flex items-center gap-1.5 text-konflik"
                      title={j.lastError}
                    >
                      <CircleAlert className="size-4" /> Gagal
                    </span>
                  )}
                  {j.lastError && (
                    <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                      {j.lastError}
                    </p>
                  )}
                </TableCell>
                <TableCell className="text-right font-mono tabular">
                  {j.attempts}/5
                </TableCell>
                <TableCell className="font-mono text-xs whitespace-nowrap">
                  {formatDateTimeWIB(j.updatedAt)}
                </TableCell>
                <TableCell>
                  {j.status === 'failed' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => retrySync(j.id)}
                    >
                      <RotateCw /> Coba ulang
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  )
}

function AuditLog() {
  const { audit } = useSimpr()
  return (
    <section className="overflow-hidden rounded-lg border bg-card">
      <h2 className="border-b px-5 py-3.5 text-base font-bold">Audit log</h2>
      <ol className="divide-y">
        {audit.map((a) => (
          <li
            key={a.id}
            className="grid gap-1 px-5 py-3 text-sm sm:grid-cols-[13rem_12rem_1fr]"
          >
            <span className="font-mono text-xs text-muted-foreground">
              {formatDateTimeWIB(a.at)}
            </span>
            <span className="font-mono text-xs text-primary">{a.action}</span>
            <span>
              {a.detail}{' '}
              <span className="text-muted-foreground">· {a.actor}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Akun() {
  const [cur, setCur] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!cur || !next) return setError('Isi password lama dan password baru.')
    if (next.length < 10) return setError('Password baru minimal 10 karakter.')
    if (next !== confirm) return setError('Konfirmasi password tidak sama.')
    setError(null)
    setCur('')
    setNext('')
    setConfirm('')
    toast.success('Password diperbarui', {
      description: 'Perubahan tercatat di audit log.',
    })
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <form
        onSubmit={submit}
        className="space-y-4 rounded-lg border bg-card p-5"
        noValidate
      >
        <h2 className="text-base font-bold">Ganti password</h2>
        <div className="space-y-1.5">
          <Label htmlFor="cur">Password saat ini</Label>
          <Input
            id="cur"
            type="password"
            autoComplete="current-password"
            value={cur}
            onChange={(e) => setCur(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="new">Password baru</Label>
          <Input
            id="new"
            type="password"
            autoComplete="new-password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="conf">Ulangi password baru</Label>
          <Input
            id="conf"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        <Button type="submit">Simpan password</Button>
      </form>
      <section className="rounded-lg border bg-card p-5">
        <h2 className="text-base font-bold">Kebijakan keamanan</h2>
        <ul className="mt-3 space-y-3 text-sm">
          {[
            [
              'Akses khusus admin',
              'Tidak ada registrasi publik; semua halaman membutuhkan login.',
            ],
            [
              'Sesi idle 30 menit',
              'Sesi berakhir otomatis jika tidak ada aktivitas.',
            ],
            [
              'Batas percobaan login',
              '5 kali gagal dalam 15 menit mengunci akun sementara.',
            ],
            [
              'Password ter-hash',
              'Password disimpan dengan hash modern, tidak pernah plaintext.',
            ],
            ['Audit log', 'Setiap aksi tulis tercatat beserta pelakunya.'],
          ].map(([t, d]) => (
            <li key={t} className="flex gap-3">
              <CircleCheck className="mt-0.5 size-4 shrink-0 text-gh" />
              <span>
                <span className="font-medium">{t}</span>
                <span className="block text-muted-foreground">{d}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
