import { useEffect, useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { ArrowRight, Eye, EyeOff, KeyRound, LockKeyhole, ShieldCheck } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useSimpr } from '@/lib/simpr-store'

export const Route = createFileRoute('/')({
  component: LoginPage,
})

const MAX_ATTEMPTS = 5

function LoginPage() {
  const navigate = useNavigate()
  const { session, login } = useSimpr()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [failed, setFailed] = useState(0)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (session) navigate({ to: '/dashboard' })
  }, [session, navigate])

  const locked = failed >= MAX_ATTEMPTS

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (locked) return
    if (!username.trim() || !password) {
      setError('Username dan password wajib diisi.')
      return
    }
    setPending(true)
    setError(null)
    await new Promise((r) => setTimeout(r, 450))
    const ok = login(username.trim(), password)
    setPending(false)
    if (!ok) {
      const next = failed + 1
      setFailed(next)
      setError(
        next >= MAX_ATTEMPTS
          ? 'Akun dikunci sementara selama 15 menit karena 5 kali gagal login.'
          : `Username atau password salah. Sisa percobaan: ${MAX_ATTEMPTS - next}.`,
      )
      return
    }
    navigate({ to: '/dashboard' })
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.15fr_1fr]">
      {/* Brand panel */}
      <section className="relative hidden overflow-hidden bg-sidebar text-sidebar-foreground lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="paper-grain pointer-events-none absolute inset-0 opacity-40" />
        <div className="relative flex items-center gap-3">
          <span className="h-1.5 w-12 bg-primary" />
          <span className="font-mono text-xs tracking-[0.25em] text-sidebar-foreground/60 uppercase">
            Bagian Sarana &amp; Prasarana
          </span>
        </div>

        <div className="relative">
          <h1 className="font-display text-[8.5rem] leading-[0.82] font-extrabold tracking-tight">
            SIMPR<span className="text-primary">.</span>
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-sidebar-foreground/75">
            Satu kali input untuk peminjaman Ruangan, Sarana Prasarana, dan
            Guest House — tercatat di database, terekap ke Spreadsheet 1 &amp;
            Spreadsheet 2, dan tampil di kalender ketersediaan.
          </p>
        </div>

        <TimetableArt />
      </section>

      {/* Form panel */}
      <section className="flex items-center justify-center px-6 py-16 sm:px-12">
        <div className="w-full max-w-sm animate-in fade-in slide-in-from-bottom-3 duration-500 motion-reduce:animate-none">
          <div className="mb-10 lg:hidden">
            <p className="font-display text-5xl font-extrabold tracking-tight">
              SIMPR<span className="text-primary">.</span>
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Peminjaman Ruangan, Sarpras &amp; Guest House
            </p>
          </div>

          <p className="font-mono text-xs tracking-[0.2em] text-primary uppercase">
            Akses khusus admin
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight">
            Masuk ke panel admin
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Tidak ada registrasi publik. Akun dibuat oleh administrator sarpras.
          </p>

          <form onSubmit={onSubmit} className="mt-8 space-y-5" noValidate>
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="mis. sarpras.admin"
                disabled={locked}
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={locked}
                  className="h-11 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground hover:text-foreground"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
              >
                {error}
              </p>
            )}

            <Button
              type="submit"
              size="lg"
              className="h-11 w-full text-base"
              disabled={pending || locked}
            >
              {pending ? 'Memeriksa…' : 'Masuk'}
              {!pending && <ArrowRight className="size-4" />}
            </Button>
          </form>

          <div className="mt-8 rounded-lg border border-dashed bg-muted/60 p-4 text-sm">
            <p className="flex items-center gap-2 font-medium">
              <KeyRound className="size-4 text-primary" /> Akun demo
            </p>
            <p className="mt-1 text-muted-foreground">
              Username <code className="font-mono text-foreground">admin</code>{' '}
              · Password <code className="font-mono text-foreground">sarpras2026</code>
            </p>
          </div>

          <ul className="mt-8 space-y-2 text-xs text-muted-foreground">
            <li className="flex items-center gap-2">
              <LockKeyhole className="size-3.5" /> Sesi otomatis berakhir setelah 30
              menit tidak aktif
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="size-3.5" /> 5 kali gagal login dalam 15 menit
              mengunci akun sementara
            </li>
          </ul>
        </div>
      </section>
    </main>
  )
}

/** Decorative room-timetable motif for the brand panel. */
function TimetableArt() {
  type Kind = 'ruangan' | 'sarpras' | 'gh' | 'konflik'
  const rows: { name: string; blocks: [number, number, Kind][] }[] = [
    { name: 'Aula Soedirman', blocks: [[1, 4, 'ruangan'], [6, 9, 'ruangan']] },
    { name: 'Lapangan Utama', blocks: [[0, 3, 'sarpras'], [7, 11, 'sarpras']] },
    { name: 'Wisma Melati', blocks: [[0, 11, 'gh']] },
    { name: 'R. Seminar Lt.3', blocks: [[2, 5, 'ruangan'], [5, 7, 'konflik']] },
  ]
  return (
    <div className="relative space-y-2.5" aria-hidden="true">
      <div className="ml-36 flex justify-between font-mono text-[10px] text-sidebar-foreground/40">
        {['07', '09', '11', '13', '15', '17'].map((h) => (
          <span key={h}>{h}:00</span>
        ))}
      </div>
      {rows.map((row, i) => (
        <div key={row.name} className="flex items-center gap-4">
          <span className="w-32 shrink-0 truncate text-xs text-sidebar-foreground/60">
            {row.name}
          </span>
          <div className="relative h-7 flex-1 rounded-sm bg-sidebar-foreground/[0.06]">
            {row.blocks.map(([s, e, kind], j) => (
              <span
                key={j}
                className={`absolute inset-y-1 rounded-[3px] animate-in fade-in slide-in-from-left-4 duration-700 motion-reduce:animate-none ${
                  kind === 'ruangan'
                    ? 'bg-ruangan'
                    : kind === 'sarpras'
                      ? 'bg-sarpras'
                      : kind === 'gh'
                        ? 'bg-gh'
                        : 'bg-konflik'
                }`}
                style={{
                  left: `${(s / 11) * 100}%`,
                  width: `${((e - s) / 11) * 100}%`,
                  animationDelay: `${150 + i * 120 + j * 80}ms`,
                  animationFillMode: 'both',
                }}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
