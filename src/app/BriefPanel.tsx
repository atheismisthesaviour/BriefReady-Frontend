'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { TBC } from '@/src/engine'
import type { BriefField } from '@/src/engine'
import { StatusBadge } from './StatusBadge'
import { briefToText, copyTextWithFallback } from './helpers'

interface BriefPanelProps {
  brief: readonly BriefField[]
  onUpdateField: (key: string, value: string) => void
}

export function BriefPanel({ brief, onUpdateField }: BriefPanelProps) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle')

  const handleCopy = async () => {
    const ok = await copyTextWithFallback(briefToText(brief))
    setCopyStatus(ok ? 'copied' : 'failed')
    window.setTimeout(() => setCopyStatus('idle'), 1800)
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#111314]/70">
          Confirmed details only. Unconfirmed fields read {TBC}.
        </p>
        <button
          type="button"
          onClick={handleCopy}
          className="ws-btn-sweep inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border-2 border-[#111314] px-5 py-2 text-xs font-semibold text-[#111314]"
        >
          {copyStatus === 'copied' ? (
            <Check className="size-4" aria-hidden="true" />
          ) : (
            <Copy className="size-4" aria-hidden="true" />
          )}
          <span aria-live="polite">
            {copyStatus === 'copied'
              ? 'Brief copied'
              : copyStatus === 'failed'
                ? 'Copy failed'
                : 'Copy brief'}
          </span>
        </button>
      </div>

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {brief.map((field) => {
          const isTbc = field.value.trim() === TBC || field.value.trim() === ''
          return (
            <div
              key={field.key}
              className="flex flex-col gap-2 rounded-2xl border border-[#111314]/15 bg-white p-4"
            >
              <dt className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor={`brief-field-${field.key}`}
                  className="text-sm font-bold text-[#111314]"
                >
                  {field.label}
                </label>
                <StatusBadge label={field.status} />
              </dt>
              <dd>
                <textarea
                  id={`brief-field-${field.key}`}
                  value={field.value}
                  onChange={(e) => onUpdateField(field.key, e.target.value)}
                  rows={2}
                  className={`w-full resize-y rounded-xl border border-[#111314]/20 bg-[#FBF7EE] px-3 py-2 text-sm text-[#111314] ${
                    isTbc ? 'italic text-[#111314]/70' : ''
                  }`}
                />
              </dd>
            </div>
          )
        })}
      </dl>
    </div>
  )
}
