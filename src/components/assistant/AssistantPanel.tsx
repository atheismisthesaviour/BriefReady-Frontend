"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, Plus, Sparkles, X } from "lucide-react";
import { useBriefReady } from "@/context/BriefReadyContext";
import type {
  AssistantFailure,
  AssistantMode,
  AssistantRequest,
  AssistantSuccess,
} from "@/lib/ai/types";

const MODES: Array<{ mode: AssistantMode; label: string; canAdd: boolean }> = [
  { mode: "questions", label: "Suggest clearer questions", canAdd: true },
  { mode: "missing", label: "Spot missing details", canAdd: true },
  { mode: "ideas", label: "Brainstorm ideas", canAdd: false },
];

type Status =
  | { kind: "idle" }
  | { kind: "loading"; mode: AssistantMode }
  | { kind: "error"; message: string }
  | { kind: "done"; mode: AssistantMode; result: AssistantSuccess };

export function AssistantPanel() {
  const { analysisOutput, projectType, addQuestion } = useBriefReady();
  const [open, setOpen] = useState(false);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [dismissed, setDismissed] = useState<Set<number>>(new Set());
  const [added, setAdded] = useState<Set<number>>(new Set());
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!open || enabled !== null) return;
    let active = true;
    fetch("/api/assistant", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { enabled: false }))
      .then((data: { enabled?: boolean }) => {
        if (active) setEnabled(Boolean(data.enabled));
      })
      .catch(() => {
        if (active) setEnabled(false);
      });
    return () => {
      active = false;
    };
  }, [open, enabled]);

  const requirements = analysisOutput?.requirements ?? [];
  const hasAnalysis = requirements.length > 0;

  const run = async (mode: AssistantMode) => {
    setStatus({ kind: "loading", mode });
    setDismissed(new Set());
    setAdded(new Set());
    // Privacy: only the project type and checklist labels/statuses are sent.
    // The client's original message and quotes are never part of this request.
    const body: AssistantRequest = {
      mode,
      projectType,
      items: requirements.map((r) => ({ label: r.label, status: r.category })),
    };
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await response.json()) as AssistantSuccess | AssistantFailure;
      if (!response.ok || "error" in data) {
        setStatus({
          kind: "error",
          message:
            "message" in data
              ? data.message
              : "The assistant couldn't respond right now.",
        });
        return;
      }
      setStatus({ kind: "done", mode, result: data });
    } catch {
      setStatus({
        kind: "error",
        message: "Couldn't reach the assistant. You can continue without it.",
      });
    }
  };

  const copy = async (text: string, index: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      window.setTimeout(() => setCopiedIndex(null), 1800);
    } catch {
      // Clipboard permission denied; nothing else to do.
    }
  };

  return (
    <section className="card-warm rounded-3xl p-5 sm:p-6">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
      >
        <span className="flex items-center gap-2 text-base font-bold text-[#292A27]">
          <Sparkles className="h-4 w-4 text-[#B9512D]" />
          Optional AI assistant
        </span>
        <span className="text-xs font-semibold text-[#B9512D]">
          {open ? "Hide" : "Show"}
        </span>
      </button>

      {open && (
        <div className="mt-4 space-y-4">
          <p className="text-xs sm:text-sm text-[#5C5952] leading-relaxed">
            Get optional suggestions. You decide what to use; nothing is added
            automatically. Your client&apos;s message and any contact details are
            never sent. Only the project type and checklist labels (like
            &ldquo;Budget range&rdquo;) are shared.
          </p>

          {enabled === false && (
            <p className="rounded-xl border border-[#E8D8C3] bg-[#F8F0E3]/70 px-3.5 py-2.5 text-xs sm:text-sm text-[#5C5952]">
              The AI assistant isn&apos;t set up on this deployment. The rest of
              BriefReady works as usual.
            </p>
          )}

          {enabled !== false && !hasAnalysis && (
            <p className="rounded-xl border border-[#E8D8C3] bg-[#F8F0E3]/70 px-3.5 py-2.5 text-xs sm:text-sm text-[#5C5952]">
              Analyse a client request first so there are checklist items to
              work from.
            </p>
          )}

          {enabled !== false && hasAnalysis && (
            <div className="flex flex-wrap gap-2">
              {MODES.map(({ mode, label }) => (
                <button
                  key={mode}
                  type="button"
                  disabled={status.kind === "loading"}
                  onClick={() => run(mode)}
                  className="rounded-full border border-[#E8D8C3] bg-[#FFFDF9] px-4 py-2 text-xs sm:text-sm font-semibold text-[#292A27] hover:border-[#B9512D] hover:text-[#B9512D] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {status.kind === "loading" && status.mode === mode
                    ? "Thinking…"
                    : label}
                </button>
              ))}
            </div>
          )}

          {status.kind === "error" && (
            <p
              role="alert"
              className="rounded-xl border border-[#E8D8C3] bg-[#FFFDF9] px-3.5 py-2.5 text-xs sm:text-sm text-[#A44232]"
            >
              {status.message}
            </p>
          )}

          {status.kind === "done" && (
            <div className="space-y-3">
              <p className="text-[11px] text-[#5C5952]">
                Shared with the AI: project type + {status.result.shared.labelCount}{" "}
                checklist label(s)
                {status.result.shared.omittedCustomCount > 0
                  ? `. ${status.result.shared.omittedCustomCount} custom item(s) were left out.`
                  : "."}
              </p>
              <ul className="space-y-2.5">
                {status.result.suggestions.map((text, index) => {
                  if (dismissed.has(index)) return null;
                  const canAdd = MODES.find((m) => m.mode === status.mode)?.canAdd;
                  const isAdded = added.has(index);
                  return (
                    <li
                      key={index}
                      className="rounded-2xl border border-dashed border-[#D98262] bg-[#F8F0E3]/60 p-3.5"
                    >
                      <span className="mb-1.5 inline-block rounded-full bg-[#FFFDF9] border border-[#E8D8C3] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#B9512D]">
                        AI suggestion
                      </span>
                      <p className="text-sm text-[#292A27]">{text}</p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {canAdd && (
                          <button
                            type="button"
                            disabled={isAdded}
                            onClick={() => {
                              addQuestion(text, "Medium", undefined, "suggested_ai");
                              setAdded((prev) => new Set(prev).add(index));
                            }}
                            className="inline-flex items-center gap-1 rounded-full bg-[#B9512D] px-3.5 py-1.5 text-xs font-semibold text-[#FFFDF9] hover:bg-[#A04222] disabled:opacity-60 transition-colors cursor-pointer"
                          >
                            {isAdded ? (
                              <>
                                <Check className="h-3.5 w-3.5" /> Added
                              </>
                            ) : (
                              <>
                                <Plus className="h-3.5 w-3.5" /> Add to questions
                              </>
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => copy(text, index)}
                          className="inline-flex items-center gap-1 rounded-full border border-[#E8D8C3] bg-[#FFFDF9] px-3.5 py-1.5 text-xs font-semibold text-[#292A27] cursor-pointer"
                        >
                          {copiedIndex === index ? (
                            <>
                              <Check className="h-3.5 w-3.5" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" /> Copy
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDismissed((prev) => new Set(prev).add(index))
                          }
                          className="inline-flex items-center gap-1 rounded-full border border-[#E8D8C3] bg-[#FFFDF9] px-3.5 py-1.5 text-xs font-semibold text-[#5C5952] cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" /> Dismiss
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
