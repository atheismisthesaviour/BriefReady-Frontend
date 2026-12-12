'use client'

import { LABEL_META } from './StatusBadge'
import { buildMessageSegments } from './helpers'
import type { Label, Point } from '@/src/engine'

interface HighlightedMessageProps {
  original: string
  points: readonly Point[]
  selectedPointId: string | null
  onSelectPoint: (pointId: string | null) => void
}

const SEGMENT_STYLE: Record<Exclude<Label, 'missing'>, string> = {
  confirmed: 'bg-[#3D5A45]/15 underline decoration-[#3D5A45] decoration-2 underline-offset-4',
  unclear: 'bg-[#2B5E5B]/15 underline decoration-[#2B5E5B] decoration-wavy underline-offset-4',
  not_requested: 'bg-[#111314]/10 line-through decoration-[#111314] decoration-2',
}

const LEGEND_ORDER: readonly Exclude<Label, 'missing'>[] = ['confirmed', 'unclear', 'not_requested']

export function HighlightedMessage({
  original,
  points,
  selectedPointId,
  onSelectPoint,
}: HighlightedMessageProps) {
  const segments = buildMessageSegments(original, points)

  return (
    <section
      aria-labelledby="original-message-heading"
      className="flex flex-col gap-4 rounded-2xl border border-[#111314]/15 bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="original-message-heading" className="text-base font-bold tracking-tight">
          Original message
        </h2>
        <span className="text-xs text-[#111314]/65">Select highlighted words to jump to point</span>
      </div>

      <div className="whitespace-pre-wrap break-words border-l-4 border-[#EB5D33] pl-4 text-sm leading-relaxed text-[#111314] sm:text-base">
        {segments.map((seg) => {
          if (seg.pointIds.length === 0 || !seg.primaryLabel || seg.primaryLabel === 'missing') {
            return <span key={`${seg.start}-${seg.end}`}>{seg.text}</span>
          }

          const isSelected = selectedPointId !== null && seg.pointIds.includes(selectedPointId)
          const style = SEGMENT_STYLE[seg.primaryLabel]
          const targetId = seg.pointIds[0]

          return (
            <button
              key={`${seg.start}-${seg.end}`}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectPoint(isSelected ? null : targetId)}
              className={`inline cursor-pointer rounded-sm px-0.5 text-left transition-colors ${style} ${
                isSelected ? 'bg-[#EB5D33]/30 ring-2 ring-[#111314]' : 'hover:bg-[#EB5D33]/20'
              }`}
            >
              {seg.text}
            </button>
          )
        })}
      </div>

      <ul className="flex flex-wrap gap-x-4 gap-y-2 border-t border-[#111314]/10 pt-3 text-xs text-[#111314]/80">
        {LEGEND_ORDER.map((label) => {
          const { text, Icon } = LABEL_META[label]
          return (
            <li key={label} className="inline-flex items-center gap-1.5">
              <Icon className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{text}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
