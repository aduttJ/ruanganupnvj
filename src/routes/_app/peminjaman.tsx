import { useState } from 'react'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  BedDouble,
  Building2,
  CircleAlert,
  CircleCheck,
  Database,
  Minus,
  Plus,
  Sheet as SheetIcon,
  CalendarDays,
  TriangleAlert,
  Warehouse,
} from 'lucide-react'
import { toast } from 'sonner'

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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { PageHeader } from '@/components/simpr/common'
import {
  TYPE_META,
  findConflicts,
  findDuplicateLetter,
  locationName,
  locationsFor,
  timeRange,
} from '@/lib/booking-logic'
import { formatShortDate, timeToMinutes } from '@/lib/dates'
import { faculties, jabatan } from '@/lib/fixtures'
import { useSimpr } from '@/lib/simpr-store'
import type { BookingType, SarprasItem } from '@/lib/types'
import { cn } from '@/lib/utils'

type Search = { jenis?: BookingType; lokasi?: string; tanggal?: string }

export const Route = createFileRoute('/_app/peminjaman')({
  head: () => ({ meta: [{ title: 'Input Peminjaman · SIMPR' }] }),
  validateSearch: (s: Record<string, unknown>): Search => ({
    jenis: s.jenis === 'sarpras' || s.jenis === 'guest_house' || s.jenis === 'ruangan' ? s.jenis : undefined,
    lokasi: typeof s.lokasi === 'string' ? s.lokasi : undefined,
    tanggal: typeof s.tanggal === 'string' ? s.tanggal : undefined,
  }),
  component: InputPeminjaman,
})

interface FormState {
  peminjamNama: string
  peminjamNim: string
  jabatanId: string
  fakultasId: string
  kegiatan: string
  noSurat: string
  tglSurat: string
  locationId: string
  tglMulai: string
  tglSelesai: string
  jamMulai: string
  jamSelesai: string
  keterangan: string
  detailWaktu: string
  items: SarprasItem[]
  nomorKamar: string
  acara: string
  pemakai: string
  catatan: string
}

const emptyForm = (tanggal = '', lokasi = ''): FormState => ({
  peminjamNama: '',
  peminjamNim: '',
  jabatanId: '',
  fakultasId: '',
  kegiatan: '',
  noSurat: '',
  tglSurat: '',
  locationId: lokasi,
  tglMulai: tanggal,
  tglSelesai: '',
  jamMulai: '',
  jamSelesai: '',
  keterangan: '',
  detailWaktu: '',
  items: [{ nama: '', qty: 1 }],
  nomorKamar: '',
  acara: '',
  pemakai: '',
  catatan: '',
})

const TAB_ICON = { ruangan: Building2, sarpras: Warehouse, guest_house: BedDouble }

function InputPeminjaman() {
  const search = Route.useSearch()
  const navigate = useNavigate()
  const { bookings, addBooking, today } = useSimpr()
  const [type, setType] = useState<BookingType>(search.jenis ?? 'ruangan')
  const [form, setForm] = useState<FormState>(() => emptyForm(search.tanggal ?? today, search.lokasi))
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({})
  const [saving, setSaving] = useState(false)

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const switchType = (t: BookingType) => {
    setType(t)
    // Location must come from the master list of the matching category.
    if (!locationsFor(t).some((l) => l.id === form.locationId)) set('locationId', '')
    setErrors({})
  }

  const needsTime = type !== 'guest_house'
  const draft = {
    type,
    locationId: form.locationId,
    tglMulai: form.tglMulai,
    tglSelesai: form.tglSelesai || form.tglMulai,
    jamMulai: form.jamMulai || undefined,
    jamSelesai: form.jamSelesai || undefined,
    nomorKamar: form.nomorKamar,
  }
  const timeReady = !needsTime || (form.jamMulai && form.jamSelesai)
  const conflicts = timeReady ? findConflicts(draft, bookings) : []
  const duplicate = findDuplicateLetter(form.noSurat, form.tglSurat, bookings)
  const canCheck = Boolean(form.locationId && form.tglMulai && timeReady && (type !== 'guest_house' || form.nomorKamar.trim()))

  function validate() {
    const e: Partial<Record<keyof FormState, string>> = {}
    const req = (k: keyof FormState, msg = 'Wajib diisi') => {
      const v = form[k]
      if (typeof v === 'string' && !v.trim()) e[k] = msg
    }
    req('peminjamNama')
    req('jabatanId', 'Pilih jabatan penanda tangan')
    req('fakultasId', 'Pilih fakultas')
    req('kegiatan')
    req('noSurat')
    req('tglSurat')
    req('locationId', 'Pilih lokasi dari master')
    req('tglMulai')
    if (form.tglSelesai && form.tglSelesai < form.tglMulai) e.tglSelesai = 'Tanggal selesai tidak boleh sebelum tanggal mulai'
    if (needsTime) {
      req('jamMulai')
      req('jamSelesai')
      if (form.jamMulai && form.jamSelesai && timeToMinutes(form.jamSelesai) <= timeToMinutes(form.jamMulai))
        e.jamSelesai = 'Jam selesai harus setelah jam mulai'
    }
    if (type === 'sarpras' && !form.items.some((i) => i.nama.trim() && i.qty > 0))
      e.items = 'Minimal satu item sarpras'
    if (type === 'guest_house') req('nomorKamar', 'Isi minimal satu nomor kamar')
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault()
    if (!validate()) {
      toast.error('Periksa kembali isian yang ditandai.')
      return
    }
    if (conflicts.length > 0) {
      const c = conflicts[0]
      toast.error(`Bentrok dengan "${c.kegiatan}" (${timeRange(c)}). Pilih waktu atau lokasi lain.`)
      return
    }
    setSaving(true)
    await new Promise((r) => setTimeout(r, 500))
    const b = addBooking({
      type,
      peminjamNama: form.peminjamNama.trim(),
      peminjamNim: form.peminjamNim.trim() || undefined,
      jabatanId: form.jabatanId,
      fakultasId: form.fakultasId,
      kegiatan: form.kegiatan.trim(),
      noSurat: form.noSurat.trim(),
      tglSurat: form.tglSurat,
      tglMulai: form.tglMulai,
      tglSelesai: form.tglSelesai || form.tglMulai,
      jamMulai: form.jamMulai || undefined,
      jamSelesai: form.jamSelesai || undefined,
      locationId: form.locationId,
      keterangan: form.keterangan.trim() || undefined,
      detailWaktu: form.detailWaktu.trim() || undefined,
      items: type === 'sarpras' ? form.items.filter((i) => i.nama.trim()) : undefined,
      nomorKamar: type === 'guest_house' ? form.nomorKamar.trim() : undefined,
      acara: type === 'guest_house' ? form.acara.trim() || undefined : undefined,
      pemakai: type === 'guest_house' ? form.pemakai.trim() || undefined : undefined,
      catatan: type === 'guest_house' ? form.catatan.trim() || undefined : undefined,
      source: 'manual',
    })
    setSaving(false)
    toast.success('Peminjaman tersimpan', {
      description: `${b.kegiatan} · ${locationName(b.locationId)} — masuk antrean sinkron Spreadsheet 1, Spreadsheet 2, dan Kalender.`,
      action: { label: 'Lihat rekap', onClick: () => navigate({ to: '/rekap' }) },
    })
    setForm(emptyForm(today))
    setErrors({})
  }

  const locs = locationsFor(type)
  const err = (k: keyof FormState) => errors[k] && <p className="text-xs text-destructive">{errors[k]}</p>

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Input manual"
        title="Input Peminjaman"
        description="Satu formulir untuk tiga jenis peminjaman. Nama lokasi wajib dipilih dari master agar kalender dan Spreadsheet 2 tetap rapi."
      />

      <Tabs value={type} onValueChange={(v) => switchType(v as BookingType)}>
        <TabsList className="h-auto w-full gap-1 p-1 sm:w-fit">
          {(Object.keys(TYPE_META) as BookingType[]).map((t) => {
            const Icon = TAB_ICON[t]
            return (
              <TabsTrigger key={t} value={t} className="gap-2 px-4 py-2">
                <span className={cn('size-2 rounded-full', TYPE_META[t].dot)} />
                <Icon className="hidden sm:block" />
                {TYPE_META[t].short}
              </TabsTrigger>
            )
          })}
        </TabsList>
      </Tabs>

      <form onSubmit={onSubmit} noValidate className="grid gap-8 xl:grid-cols-[1fr_20rem]">
        <div className="space-y-8">
          <Fieldset title="Data Peminjam" index="01">
            <Field label="Nama peminjam" required className="sm:col-span-2">
              <Input value={form.peminjamNama} onChange={(e) => set('peminjamNama', e.target.value)} placeholder="Nama penanda tangan surat" aria-invalid={!!errors.peminjamNama} />
              {err('peminjamNama')}
            </Field>
            <Field label="NIM / NIP" hint="Opsional">
              <Input value={form.peminjamNim} onChange={(e) => set('peminjamNim', e.target.value)} className="font-mono" />
            </Field>
            <Field label="Jabatan TTD" required>
              <MasterSelect value={form.jabatanId} onChange={(v) => set('jabatanId', v)} placeholder="Pilih jabatan" options={jabatan.map((j) => ({ value: j.id, label: j.nama }))} invalid={!!errors.jabatanId} />
              {err('jabatanId')}
            </Field>
            <Field label="Fakultas / Unit" required className="sm:col-span-2">
              <MasterSelect value={form.fakultasId} onChange={(v) => set('fakultasId', v)} placeholder="Pilih fakultas" options={faculties.map((f) => ({ value: f.id, label: f.nama }))} invalid={!!errors.fakultasId} />
              {err('fakultasId')}
            </Field>
            <Field label="Kegiatan" required className="sm:col-span-2">
              <Input value={form.kegiatan} onChange={(e) => set('kegiatan', e.target.value)} placeholder="mis. Seminar Nasional Energi Terbarukan" aria-invalid={!!errors.kegiatan} />
              {err('kegiatan')}
            </Field>
            <Field label="No. surat" required>
              <Input value={form.noSurat} onChange={(e) => set('noSurat', e.target.value)} className="font-mono" placeholder="041/HMTE/XII/2026" aria-invalid={!!errors.noSurat} />
              {err('noSurat')}
            </Field>
            <Field label="Tanggal surat" required>
              <Input type="date" value={form.tglSurat} onChange={(e) => set('tglSurat', e.target.value)} aria-invalid={!!errors.tglSurat} />
              {err('tglSurat')}
            </Field>
          </Fieldset>

          <Fieldset
            title={type === 'ruangan' ? 'Data Ruangan' : type === 'sarpras' ? 'Data Sarpras' : 'Data Guest House'}
            index="02"
            accent={TYPE_META[type].bar}
          >
            <Field label={type === 'ruangan' ? 'Nama ruangan' : type === 'sarpras' ? 'Tempat' : 'Nama guest house'} required className="sm:col-span-2">
              <MasterSelect value={form.locationId} onChange={(v) => set('locationId', v)} placeholder="Pilih dari master lokasi" options={locs.map((l) => ({ value: l.id, label: l.nama, meta: `${l.kapasitas} ${type === 'guest_house' ? 'kamar' : 'org'}` }))} invalid={!!errors.locationId} />
              {err('locationId')}
            </Field>
            <Field label="Tanggal mulai" required>
              <Input type="date" value={form.tglMulai} onChange={(e) => set('tglMulai', e.target.value)} aria-invalid={!!errors.tglMulai} />
              {err('tglMulai')}
            </Field>
            <Field label="Tanggal selesai" hint="Kosongkan jika 1 hari">
              <Input type="date" value={form.tglSelesai} min={form.tglMulai} onChange={(e) => set('tglSelesai', e.target.value)} aria-invalid={!!errors.tglSelesai} />
              {err('tglSelesai')}
            </Field>
            {needsTime && (
              <>
                <Field label="Jam mulai" required>
                  <Input type="time" value={form.jamMulai} onChange={(e) => set('jamMulai', e.target.value)} className="font-mono" aria-invalid={!!errors.jamMulai} />
                  {err('jamMulai')}
                </Field>
                <Field label="Jam selesai" required>
                  <Input type="time" value={form.jamSelesai} onChange={(e) => set('jamSelesai', e.target.value)} className="font-mono" aria-invalid={!!errors.jamSelesai} />
                  {err('jamSelesai')}
                </Field>
              </>
            )}

            {type === 'sarpras' && (
              <div className="space-y-2 sm:col-span-2">
                <Label>
                  Detail sarpras <span className="text-primary">*</span>
                </Label>
                <div className="space-y-2">
                  {form.items.map((it, i) => (
                    <div key={i} className="flex gap-2">
                      <Input
                        value={it.nama}
                        onChange={(e) => set('items', form.items.map((x, j) => (j === i ? { ...x, nama: e.target.value } : x)))}
                        placeholder="Nama barang, mis. Kursi lipat"
                        aria-label={`Nama item ${i + 1}`}
                      />
                      <Input
                        type="number"
                        min={1}
                        value={it.qty}
                        onChange={(e) => set('items', form.items.map((x, j) => (j === i ? { ...x, qty: Math.max(1, Number(e.target.value) || 1) } : x)))}
                        className="w-24 font-mono"
                        aria-label={`Jumlah item ${i + 1}`}
                      />
                      <Button type="button" variant="outline" size="icon" disabled={form.items.length === 1} onClick={() => set('items', form.items.filter((_, j) => j !== i))} aria-label={`Hapus item ${i + 1}`}>
                        <Minus />
                      </Button>
                    </div>
                  ))}
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => set('items', [...form.items, { nama: '', qty: 1 }])}>
                  <Plus /> Tambah item
                </Button>
                {err('items')}
              </div>
            )}

            {type === 'guest_house' && (
              <>
                <Field label="Nomor kamar" required hint="Satu kamar per baris">
                  <Textarea value={form.nomorKamar} onChange={(e) => set('nomorKamar', e.target.value)} rows={3} className="font-mono" placeholder={'101\n102'} aria-invalid={!!errors.nomorKamar} />
                  {err('nomorKamar')}
                </Field>
                <Field label="Pemakai">
                  <Textarea value={form.pemakai} onChange={(e) => set('pemakai', e.target.value)} rows={3} placeholder="Nama tamu yang menginap" />
                </Field>
                <Field label="Acara" className="sm:col-span-2">
                  <Input value={form.acara} onChange={(e) => set('acara', e.target.value)} placeholder="mis. Visitasi Akreditasi" />
                </Field>
              </>
            )}

            <Field label={type === 'guest_house' ? 'Detail guest house' : 'Keterangan'}>
              <Textarea value={form.keterangan} onChange={(e) => set('keterangan', e.target.value)} rows={2} />
            </Field>
            <Field label="Detail waktu" hint="mis. gladi, setup, bongkar">
              <Textarea value={form.detailWaktu} onChange={(e) => set('detailWaktu', e.target.value)} rows={2} />
            </Field>
            {type === 'guest_house' && (
              <Field label="Catatan" className="sm:col-span-2">
                <Textarea value={form.catatan} onChange={(e) => set('catatan', e.target.value)} rows={2} />
              </Field>
            )}
          </Fieldset>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-20 xl:self-start">
          <div className="rounded-lg border bg-card p-5">
            <p className="font-mono text-[11px] tracking-[0.2em] text-muted-foreground uppercase">Cek real-time</p>
            <div className="mt-3" aria-live="polite">
              {!canCheck ? (
                <p className="text-sm text-muted-foreground">
                  Pilih lokasi, tanggal{needsTime ? ', dan jam' : ', dan nomor kamar'} untuk memeriksa ketersediaan.
                </p>
              ) : conflicts.length > 0 ? (
                <div className="space-y-3">
                  <p className="flex items-center gap-2 text-sm font-semibold text-konflik">
                    <CircleAlert className="size-4" /> Bentrok jadwal
                  </p>
                  {conflicts.map((c) => (
                    <div key={c.id} className="rounded-md border border-konflik/30 bg-konflik/5 p-3 text-sm">
                      <p className="font-medium">{c.kegiatan}</p>
                      <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                        {formatShortDate(c.tglMulai)} · {timeRange(c)}
                      </p>
                      <p className="text-xs text-muted-foreground">{c.peminjamNama}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="flex items-start gap-2 text-sm font-medium text-gh">
                  <CircleCheck className="mt-0.5 size-4 shrink-0" />
                  {locationName(form.locationId)} tersedia pada waktu ini.
                </p>
              )}
              {duplicate && (
                <div className="mt-3 flex items-start gap-2 rounded-md border border-chart-5/40 bg-chart-5/10 p-3 text-xs">
                  <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
                  <span>
                    No. surat yang sama sudah tercatat untuk "{duplicate.kegiatan}". Pastikan ini bukan input ganda.
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-lg border bg-card p-5">
            <p className="font-mono text-[11px] tracking-[0.2em] text-muted-foreground uppercase">Setelah disimpan</p>
            <ol className="mt-3 space-y-2.5 text-sm">
              <li className="flex items-center gap-2.5"><Database className="size-4 text-primary" /> Tersimpan di database</li>
              <li className="flex items-center gap-2.5"><SheetIcon className="size-4 text-gh" /> Baris baru di Spreadsheet 1</li>
              <li className="flex items-center gap-2.5"><SheetIcon className="size-4 text-gh" /> Tab lokasi di Spreadsheet 2</li>
              <li className="flex items-center gap-2.5"><CalendarDays className="size-4 text-ruangan" /> Event di kalender lokasi</li>
            </ol>
          </div>

          <Button type="submit" size="lg" className="h-11 w-full" disabled={saving}>
            {saving ? 'Menyimpan…' : 'Simpan peminjaman'}
          </Button>
          <Button type="button" variant="ghost" className="w-full" asChild>
            <Link to="/kalender">Cek ketersediaan di kalender</Link>
          </Button>
        </aside>
      </form>
    </div>
  )
}

function Fieldset({ title, index, accent = 'bg-primary', children }: { title: string; index: string; accent?: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-lg border bg-card">
      <legend className="sr-only">{title}</legend>
      <div className="flex items-center gap-3 border-b px-5 py-3.5">
        <span className={cn('h-4 w-1 rounded-full', accent)} />
        <span className="font-mono text-xs text-muted-foreground">{index}</span>
        <h2 className="text-base font-bold tracking-wide uppercase">{title}</h2>
      </div>
      <div className="grid gap-x-5 gap-y-4 p-5 sm:grid-cols-2">{children}</div>
    </fieldset>
  )
}

function Field({ label, required, hint, className, children }: { label: string; required?: boolean; hint?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label className="flex items-baseline gap-1">
        {label}
        {required && <span className="text-primary">*</span>}
        {hint && <span className="ml-auto text-xs font-normal text-muted-foreground">{hint}</span>}
      </Label>
      {children}
    </div>
  )
}

function MasterSelect({
  value,
  onChange,
  placeholder,
  options,
  invalid,
}: {
  value: string
  onChange: (v: string) => void
  placeholder: string
  options: { value: string; label: string; meta?: string }[]
  invalid?: boolean
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full" aria-invalid={invalid}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
            {o.meta && <span className="ml-2 font-mono text-[11px] text-muted-foreground">{o.meta}</span>}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
