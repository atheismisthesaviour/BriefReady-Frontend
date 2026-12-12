import { Ban, Check, CircleDashed, HelpCircle } from 'lucide-react'
import type { Label } from '@/src/engine'

interface StatusMeta {
  text: string
  className: string
  Icon: typeof Check
}

export const LABEL_META: Record<Label, StatusMeta> = {
  confirmed: {
    text: 'Confirmed',
    className: 'bg-[#3D5A45] text-[#FBF7EE] border border-[#3D5A45]',
    Icon: Check,
  },
  unclear: {
    text: 'Unclear',
    className: 'bg-[#2B5E5B] text-[#FBF7EE] border border-[#2B5E5B]',
    Icon: HelpCircle,
  },
  missing: {
    text: 'Missing',
    className: 'bg-[#FBF7EE] text-[#111314] border border-[#111314]/35',
    Icon: CircleDashed,
  },
  not_requested: {
    text: 'Not requested',
    className: 'bg-[#111314] text-[#FBF7EE] border border-[#111314]',
    Icon: Ban,
  },
}

export function StatusBadge({ label, className = '' }: { label: Label; className?: string }) {
  const { text, className: badgeCls, Icon } = LABEL_META[label]
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tracking-wide ${badgeCls} ${className}`}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{text}</span>
    </span>
  )
}
