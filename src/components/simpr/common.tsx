import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { STATUS_META, TYPE_META } from '@/lib/booking-logic'
import type { BookingStatus, BookingType } from '@/lib/types'

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string
  title: string
  description?: string
  actions?: React.ReactNode
}) {
  return (
    <header className="flex flex-col gap-4 border-b pb-6 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="font-mono text-[11px] tracking-[0.22em] text-primary uppercase">{eyebrow}</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight md:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}

export function TypeBadge({ type, className }: { type: BookingType; className?: string }) {
  const m = TYPE_META[type]
  return (
    <Badge variant="outline" className={cn('gap-1.5 font-medium', m.chip, className)}>
      <span className={cn('size-1.5 rounded-full', m.dot)} />
      {m.short}
    </Badge>
  )
}

export function StatusBadge({ status }: { status: BookingStatus }) {
  const m = STATUS_META[status]
  return (
    <Badge variant="outline" className={cn('font-medium', m.className)}>
      {m.label}
    </Badge>
  )
}

export function EmptyState({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode
  title: string
  children?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed bg-muted/40 px-6 py-12 text-center">
      <div className="mb-3 text-muted-foreground [&_svg]:size-8">{icon}</div>
      <p className="font-medium">{title}</p>
      {children && <div className="mt-1 max-w-sm text-sm text-muted-foreground">{children}</div>}
    </div>
  )
}
