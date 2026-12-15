"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  Info,
  Lock,
  Plus,
  Quote,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/workspace/AppShell";
import { CategoryBadge } from "@/components/shared/StatusBadge";
import { useBriefReady } from "@/context/BriefReadyContext";
import {
  PROJECT_TYPE_LABELS,
  verifyQuoteInMessage,
} from "@/lib/engine/adapter";
import type {
  ExtractedRequirement,
  RequirementCategory,
} from "@/lib/engine/types";

function HighlightedMessage({
  message,
  highlightQuote,
  highlightCategory,
}: {
  message: string;
  highlightQuote: string | null;
  highlightCategory: RequirementCategory | null;
}) {
  if (!message) return null;

  if (!highlightQuote) {
    return (
      <p className="whitespace-pre-wrap text-sm sm:text-base leading-relaxed text-[#292A27]">
        {message}
      </p>
    );
  }

  const lowerMsg = message.toLowerCase();
  const lowerQuote = highlightQuote.trim().toLowerCase();
  const idx = lowerQuote ? lowerMsg.indexOf(lowerQuote) : -1;

  if (idx === -1) {
    return (
      <p className="whitespace-pre-wrap text-sm sm:text-base leading-relaxed text-[#292A27]">
        {message}
      </p>
    );
  }

  const before = message.slice(0, idx);
  const match = message.slice(idx, idx + highlightQuote.trim().length);
  const after = message.slice(idx + highlightQuote.trim().length);

  const highlightStyle =
    highlightCategory === "confirmed"
      ? "bg-[#E6F2EA] text-[#2B6649] border-b-2 border-[#2B6649]"
      : "bg-[#FBF0DA] text-[#945B14] border-b-2 border-[#945B14]";

  return (
    <p className="whitespace-pre-wrap text-sm sm:text-base leading-relaxed text-[#292A27]">
      {before}
      <mark className={`rounded px-1 py-0.5 font-semibold ${highlightStyle}`}>
        {match}
      </mark>
      {after}
    </p>
  );
}

export default function AnalysisResultsPage() {
  const {
    originalMessage,
    projectType,
    analysisOutput,
    isDemonstration,
    engineConnected,
    loadRound1Demo,
    addManualRequirement,
    removeRequirement,
  } = useBriefReady();

  const [activeQuote, setActiveQuote] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] =
    useState<RequirementCategory | null>(null);

  const [showManualForm, setShowManualForm] = useState(false);
  const [manualCategory, setManualCategory] =
    useState<RequirementCategory>("confirmed");
  const [manualLabel, setManualLabel] = useState("");
  const [manualSummary, setManualSummary] = useState("");
  const [manualQuote, setManualQuote] = useState("");

  const hasOriginalMessage = Boolean(originalMessage.trim());

  const requirements = useMemo(
    () => analysisOutput?.requirements ?? [],
    [analysisOutput]
  );

  const confirmed = requirements.filter((r) => r.category === "confirmed");
  const unclear = requirements.filter((r) => r.category === "unclear");
  const missing = requirements.filter((r) => r.category === "missing");

  const quotePreviewValid =
    manualCategory === "missing" ||
    verifyQuoteInMessage(originalMessage, manualQuote);

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualLabel.trim()) return;
    addManualRequirement({
      label: manualLabel,
      summary:
        manualSummary.trim() ||
        (manualCategory === "missing"
          ? "Not mentioned in the client's message."
          : "Added during review."),
      category: manualCategory,
      clientQuote: manualCategory === "missing" ? null : manualQuote.trim(),
    });
    setManualLabel("");
    setManualSummary("");
    setManualQuote("");
    setShowManualForm(false);
  };

  const renderRequirementCard = (req: ExtractedRequirement) => {
    const isSelected =
      activeQuote && req.clientQuote && activeQuote === req.clientQuote;

    return (
      <div
        key={req.id}
        onMouseEnter={() => {
          setActiveQuote(req.clientQuote);
          setActiveCategory(req.category);
        }}
        onMouseLeave={() => {
          setActiveQuote(null);
          setActiveCategory(null);
        }}
        onClick={() => {
          if (req.clientQuote) {
            setActiveQuote(req.clientQuote);
            setActiveCategory(req.category);
          }
        }}
        className={`rounded-2xl border p-4 transition-all ${
          isSelected
            ? "border-[#B9512D] bg-[#FFFDF9] shadow-sm"
            : "border-[#E8D8C3] bg-[#FFFDF9]/95 hover:border-[#D98262]"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <CategoryBadge category={req.category} />
              {req.origin === "manual" && (
                <span className="rounded-full border border-[#E8D8C3] bg-[#F3E8D7] px-2 py-0.5 text-[10px] font-semibold text-[#5C5952]">
                  Manual
                </span>
              )}
              <h3 className="text-sm sm:text-base font-bold text-[#292A27]">
                {req.label}
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#5C5952] leading-snug">
              {req.summary}
            </p>
            {req.reason && (
              <p className="text-xs text-[#945B14]">{req.reason}</p>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              removeRequirement(req.id);
            }}
            aria-label={`Remove ${req.label}`}
            className="text-[#9A9389] hover:text-[#A44232] p-1 rounded-lg transition-colors cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-2.5 pt-2 border-t border-[#E8D8C3]/60 flex items-center gap-2 text-xs">
          {req.clientQuote ? (
            <>
              <Quote className="h-3.5 w-3.5 text-[#B9512D] shrink-0" />
              <span className="font-mono-quote rounded-md bg-[#F3E8D7] px-2 py-0.5 text-[#292A27]">
                “{req.clientQuote}”
              </span>
              {req.quoteVerified && (
                <span className="text-[11px] font-semibold text-[#2B6649]">
                  ✓ Verified
                </span>
              )}
            </>
          ) : (
            <span className="italic text-[#A44232]">nothing said</span>
          )}
        </div>
      </div>
    );
  };

  return (
    <AppShell
      title="Analysis Results"
      subtitle="Confirmed requirements, unclear wording, and missing decisions."
      actions={
        hasOriginalMessage ? (
          <Link
            href="/brief-editor"
            className="inline-flex items-center gap-2 rounded-full bg-[#B9512D] px-6 py-2.5 text-sm font-semibold text-[#FFFDF9] shadow-sm hover:bg-[#A04222] transition-colors"
          >
            Continue to Brief Editor
            <ArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <Link
            href="/request-input"
            className="inline-flex items-center gap-2 rounded-full bg-[#B9512D] px-6 py-2.5 text-sm font-semibold text-[#FFFDF9] shadow-sm hover:bg-[#A04222] transition-colors"
          >
            Paste Request First
            <ArrowRight className="h-4 w-4" />
          </Link>
        )
      }
    >
      {!hasOriginalMessage ? (
        <div className="card-warm rounded-3xl p-8 text-center max-w-xl mx-auto space-y-4">
          <div className="mx-auto h-11 w-11 rounded-2xl bg-[#FCE9E4] text-[#B9512D] flex items-center justify-center">
            <AlertCircle className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-bold text-[#292A27]">
            No Client Message Yet
          </h2>
          <p className="text-sm text-[#5C5952]">
            Paste a client request first so requirements can be verified against
            the original wording.
          </p>
          <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/request-input"
              className="inline-flex items-center gap-2 rounded-full bg-[#B9512D] px-6 py-2.5 text-sm font-semibold text-[#FFFDF9] hover:bg-[#A04222] transition-colors"
            >
              Go to Request Input
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={loadRound1Demo}
              className="inline-flex items-center rounded-full border border-[#E8D8C3] bg-[#FFFDF9] px-5 py-2.5 text-sm font-semibold text-[#292A27] hover:bg-[#F3E8D7] transition-colors cursor-pointer"
            >
              Load Sample
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Compact Status Bar */}
          {!engineConnected && (
            <div className="mb-5 rounded-2xl border border-[#E5C88B]/90 bg-[#FBF0DA]/75 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#292A27]">
                <Info className="h-4 w-4 text-[#945B14] shrink-0" />
                {isDemonstration ? (
                  <span>
                    <strong className="text-[#945B14]">Sample data</strong>{" "}
                    loaded for preview.
                  </span>
                ) : analysisOutput?.engineState === "demonstration" ? (
                  <span>
                    <strong className="text-[#945B14]">
                      Local rule-based analysis:
                    </strong>{" "}
                    Verified against your original message.
                  </span>
                ) : (
                  <span>
                    <strong className="text-[#945B14]">
                      Analysis engine pending:
                    </strong>{" "}
                    Log points manually or load sample data.
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowManualForm((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#292A27] px-3.5 py-1.5 text-xs font-semibold text-[#F8F0E3] hover:bg-[#B9512D] transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Log Point
                </button>
                {!isDemonstration && (
                  <button
                    type="button"
                    onClick={loadRound1Demo}
                    className="inline-flex items-center rounded-full border border-[#945B14]/35 bg-[#FFFDF9] px-3.5 py-1.5 text-xs font-semibold text-[#945B14] hover:bg-[#F3E8D7] transition-colors cursor-pointer"
                  >
                    Load Sample
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Side-by-Side Review Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Original Client Message */}
            <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
              <section className="card-warm rounded-3xl p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E8D8C3]">
                  <h2 className="text-base font-bold text-[#292A27]">
                    Original Message
                  </h2>
                  <span className="rounded-full border border-[#E8D8C3] bg-[#F3E8D7] px-2.5 py-0.5 text-xs font-semibold text-[#5C5952]">
                    {PROJECT_TYPE_LABELS[projectType]}
                  </span>
                </div>

                <div className="mt-4 rounded-2xl border border-[#E8D8C3] bg-[#F8F0E3]/65 p-4">
                  <HighlightedMessage
                    message={originalMessage}
                    highlightQuote={activeQuote}
                    highlightCategory={activeCategory}
                  />
                </div>
              </section>

              {/* Collapsible Privacy Payload */}
              <details className="card-warm-subtle rounded-2xl px-4 py-3 text-xs text-[#5C5952]">
                <summary className="flex items-center justify-between gap-2 cursor-pointer font-semibold text-[#2B6649] list-none">
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5" />
                    Privacy payload (labels only)
                  </span>
                  <ChevronDown className="h-4 w-4" />
                </summary>
                <pre className="mt-3 overflow-x-auto rounded-xl bg-[#292A27] p-3 font-mono-quote text-[11px] text-[#F8F0E3]">
                  {JSON.stringify(
                    {
                      projectType,
                      checklistLabels: requirements.map((r) => ({
                        label: r.label,
                        status: r.category,
                      })),
                    },
                    null,
                    2
                  )}
                </pre>
              </details>
            </div>

            {/* Right: Three Categories */}
            <div className="lg:col-span-7 space-y-5">
              {showManualForm && (
                <form
                  onSubmit={handleManualAdd}
                  className="card-warm rounded-3xl p-5 space-y-3.5 border-[#B9512D]/50"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#292A27]">
                      Log Requirement or Gap
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowManualForm(false)}
                      className="text-xs font-semibold text-[#5C5952] hover:text-[#292A27]"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      aria-label="Category"
                      value={manualCategory}
                      onChange={(e) =>
                        setManualCategory(e.target.value as RequirementCategory)
                      }
                      className="rounded-xl border border-[#E8D8C3] bg-[#FFFDF9] px-3 py-2 text-sm"
                    >
                      <option value="confirmed">Confirmed</option>
                      <option value="unclear">Unclear</option>
                      <option value="missing">Missing</option>
                    </select>
                    <input
                      type="text"
                      required
                      value={manualLabel}
                      onChange={(e) => setManualLabel(e.target.value)}
                      placeholder="Requirement title..."
                      className="rounded-xl border border-[#E8D8C3] bg-[#FFFDF9] px-3 py-2 text-sm"
                    />
                  </div>

                  {manualCategory !== "missing" && (
                    <div>
                      <input
                        type="text"
                        value={manualQuote}
                        onChange={(e) => setManualQuote(e.target.value)}
                        placeholder='Exact client quote e.g. "a form"'
                        className="w-full rounded-xl border border-[#E8D8C3] bg-[#FFFDF9] px-3 py-2 text-sm font-mono-quote"
                      />
                      {manualCategory === "confirmed" &&
                        manualQuote.trim() &&
                        !quotePreviewValid && (
                          <p className="mt-1 text-xs text-[#945B14]">
                            Not found verbatim — will be marked Unclear.
                          </p>
                        )}
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={manualSummary}
                      onChange={(e) => setManualSummary(e.target.value)}
                      placeholder="Short note (optional)"
                      className="flex-1 rounded-xl border border-[#E8D8C3] bg-[#FFFDF9] px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="rounded-full bg-[#B9512D] px-5 py-2 text-xs font-semibold text-[#FFFDF9] hover:bg-[#A04222] cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </form>
              )}

              {/* Confirmed */}
              <section className="rounded-3xl border border-[#B5D7C2] bg-[#E6F2EA]/55 p-5">
                <div className="flex items-center gap-2 mb-3.5">
                  <CheckCircle2 className="h-5 w-5 text-[#2B6649]" />
                  <h2 className="text-base sm:text-lg font-bold text-[#292A27]">
                    Confirmed ({confirmed.length})
                  </h2>
                </div>
                {confirmed.length > 0 ? (
                  <div className="space-y-3">
                    {confirmed.map(renderRequirementCard)}
                  </div>
                ) : (
                  <p className="text-xs sm:text-sm text-[#5C5952]">
                    No confirmed requirements yet.
                  </p>
                )}
              </section>

              {/* Unclear */}
              <section className="rounded-3xl border border-[#E5C88B] bg-[#FBF0DA]/60 p-5">
                <div className="flex items-center gap-2 mb-3.5">
                  <HelpCircle className="h-5 w-5 text-[#945B14]" />
                  <h2 className="text-base sm:text-lg font-bold text-[#292A27]">
                    Unclear ({unclear.length})
                  </h2>
                </div>
                {unclear.length > 0 ? (
                  <div className="space-y-3">
                    {unclear.map(renderRequirementCard)}
                  </div>
                ) : (
                  <p className="text-xs sm:text-sm text-[#5C5952]">
                    No unclear phrases flagged.
                  </p>
                )}
              </section>

              {/* Missing */}
              <section className="rounded-3xl border border-[#E7ACA0] bg-[#FCE9E4]/60 p-5">
                <div className="flex items-center gap-2 mb-3.5">
                  <AlertCircle className="h-5 w-5 text-[#A44232]" />
                  <h2 className="text-base sm:text-lg font-bold text-[#292A27]">
                    Missing ({missing.length})
                  </h2>
                </div>
                {missing.length > 0 ? (
                  <div className="space-y-3">
                    {missing.map(renderRequirementCard)}
                  </div>
                ) : (
                  <p className="text-xs sm:text-sm text-[#5C5952]">
                    No missing decisions identified.
                  </p>
                )}
              </section>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <Link
                  href="/request-input"
                  className="inline-flex items-center rounded-full border border-[#E8D8C3] bg-[#FFFDF9] px-5 py-2.5 text-sm font-semibold text-[#292A27] hover:bg-[#F3E8D7] transition-colors"
                >
                  ← Edit Message
                </Link>
                <Link
                  href="/brief-editor"
                  className="inline-flex items-center gap-2 rounded-full bg-[#B9512D] px-7 py-3 text-sm font-semibold text-[#FFFDF9] shadow-sm hover:bg-[#A04222] transition-colors"
                >
                  Continue to Brief Editor
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
