import type { Status } from '@/lib/analyze'
import { cn } from '@/lib/utils'

const STYLES: Record<Status, string> = {
  confirmed: 'bg-confirmed text-confirmed-foreground',
  unclear: 'bg-unclear text-unclear-foreground',
  missing: 'border border-missing bg-transparent text-missing',
  excluded: 'bg-foreground text-background',
}

const LABELS: Record<Status, string> = {
  confirmed: 'Confirmed',
  unclear: 'Unclear',
  missing: 'Missing',
  excluded: 'Not requested',
}

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide',
        STYLES[status],
        className,
      )}
    >
      {LABELS[status]}
    </span>
  )
}
