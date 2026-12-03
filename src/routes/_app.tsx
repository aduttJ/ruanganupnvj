import { useEffect, useState } from 'react'
import { Link, Outlet, createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  CalendarRange,
  ClipboardPlus,
  FileScan,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings2,
  Sheet as SheetIcon,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { formatLongDate } from '@/lib/dates'
import { useSimpr } from '@/lib/simpr-store'

export const Route = createFileRoute('/_app')({
  component: AppLayout,
})

const IDLE_LIMIT_MS = 30 * 60 * 1000

type NavItem = {
  to: '/dashboard' | '/peminjaman' | '/rekap' | '/kalender' | '/pengaturan'
  label: string
  icon: React.ComponentType<{ className?: string }>
}

const NAV: { group: string; items: (NavItem | { soon: true; label: string; icon: NavItem['icon'] })[] }[] = [
  {
    group: 'Utama',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/peminjaman', label: 'Input Peminjaman', icon: ClipboardPlus },
      { soon: true, label: 'Scan PDF Surat', icon: FileScan },
      { to: '/rekap', label: 'Rekap & Spreadsheet', icon: SheetIcon },
    ],
  },
  { group: 'Jadwal', items: [{ to: '/kalender', label: 'Kalender & Ketersediaan', icon: CalendarRange }] },
  { group: 'Master Data', items: [{ to: '/pengaturan', label: 'Pengaturan', icon: Settings2 }] },
]

function AppLayout() {
  const { ready, session, logout, today } = useSimpr()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    if (ready && !session) navigate({ to: '/' })
  }, [ready, session, navigate])

  // Idle auto-logout after 30 minutes without input.
  useEffect(() => {
    if (!session) return
    let timer: ReturnType<typeof setTimeout>
    const reset = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        logout()
        toast.warning('Sesi berakhir karena tidak ada aktivitas selama 30 menit.')
      }, IDLE_LIMIT_MS)
    }
    const events = ['mousemove', 'keydown', 'pointerdown', 'scroll'] as const
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }))
    reset()
    return () => {
      clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, reset))
    }
  }, [session, logout])

  if (!ready || !session) {
    return (
      <div className="flex min-h-screen">
        <div className="hidden w-64 bg-sidebar lg:block" />
        <div className="flex-1 space-y-4 p-10">
          <Skeleton className="h-10 w-72" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    )
  }

  const handleLogout = () => {
    logout()
    navigate({ to: '/' })
  }

  const sidebar = (
    <SidebarContent
      nama={session.nama}
      onNavigate={() => setMenuOpen(false)}
      onLogout={handleLogout}
    />
  )

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 bg-sidebar text-sidebar-foreground lg:block">
        {sidebar}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur sm:px-6">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Buka menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 border-0 bg-sidebar p-0 text-sidebar-foreground">
              <SheetTitle className="sr-only">Menu navigasi</SheetTitle>
              <SheetDescription className="sr-only">Navigasi utama SIMPR</SheetDescription>
              {sidebar}
            </SheetContent>
          </Sheet>
          <span className="font-display text-lg font-extrabold tracking-tight lg:hidden">
            SIMPR<span className="text-primary">.</span>
          </span>
          <p className="ml-auto font-mono text-xs text-muted-foreground">
            {formatLongDate(today)} · WIB
          </p>
        </header>

        <main className="mx-auto w-full max-w-content flex-1 px-4 py-8 sm:px-6 lg:px-10">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

function SidebarContent({
  nama,
  onNavigate,
  onLogout,
}: {
  nama: string
  onNavigate: () => void
  onLogout: () => void
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="px-6 pt-7 pb-8">
        <Link to="/dashboard" onClick={onNavigate} className="block">
          <span className="font-display text-3xl font-extrabold tracking-tight">
            SIMPR<span className="text-sidebar-primary">.</span>
          </span>
          <span className="mt-1 block text-[11px] leading-snug text-sidebar-foreground/55">
            Peminjaman Ruangan, Sarpras &amp; Guest House
          </span>
        </Link>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3" aria-label="Navigasi utama">
        {NAV.map((g) => (
          <div key={g.group}>
            <p className="px-3 pb-2 font-mono text-[10px] tracking-[0.2em] text-sidebar-foreground/40 uppercase">
              {g.group}
            </p>
            <ul className="space-y-0.5">
              {g.items.map((item) => {
                const Icon = item.icon
                if ('soon' in item) {
                  return (
                    <li key={item.label}>
                      <span className="flex cursor-not-allowed items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground/35">
                        <Icon className="size-4" />
                        {item.label}
                        <span className="ml-auto rounded bg-sidebar-accent px-1.5 py-0.5 font-mono text-[9px] tracking-wider text-sidebar-foreground/60 uppercase">
                          Segera
                        </span>
                      </span>
                    </li>
                  )
                }
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      onClick={onNavigate}
                      className="group relative flex items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground motion-reduce:transition-none"
                      activeProps={{
                        className:
                          'bg-sidebar-accent !text-sidebar-foreground before:absolute before:inset-y-1.5 before:-left-3 before:w-1 before:rounded-r before:bg-sidebar-primary',
                      }}
                    >
                      <Icon className="size-4" />
                      {item.label}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-sidebar-border p-4">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-full bg-sidebar-primary font-display text-sm font-bold text-sidebar-primary-foreground">
            {nama
              .split(' ')
              .map((p) => p[0])
              .slice(0, 2)
              .join('')}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{nama}</p>
            <p className="text-xs text-sidebar-foreground/50">Admin Sarpras</p>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onLogout}
            className="text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
            aria-label="Keluar"
          >
            <LogOut />
          </Button>
        </div>
      </div>
    </div>
  )
}
