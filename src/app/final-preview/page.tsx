"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckSquare,
  Copy,
  Download,
  Printer,
  Quote,
} from "lucide-react";
import { AppShell } from "@/components/workspace/AppShell";
import { CategoryBadge, PriorityBadge } from "@/components/shared/StatusBadge";
import { useBriefReady } from "@/context/BriefReadyContext";
import { PROJECT_TYPE_LABELS } from "@/lib/engine/adapter";
import type { PriorityLevel } from "@/lib/engine/types";
import {
  downloadBriefAsPdf,
  formatBriefAsPlainText,
} from "@/lib/export-utils";

const PRIORITY_ORDER: PriorityLevel[] = ["High", "Medium", "Low"];

export default function FinalPreviewPage() {
  const {
    briefDraft,
    analysisOutput,
    questions,
    originalMessage,
    isDemonstration,
  } = useBriefReady();

  const [copied, setCopied] = useState(false);
  const [pdfDownloaded, setPdfDownloaded] = useState(false);

  const requirements = analysisOutput?.requirements ?? [];
  const activeDeliverables = briefDraft.deliverables.filter((d) => d.included);
  const sortedQuestions = [...questions].sort(
    (a, b) =>
      PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority)
  );

  const handleCopy = async () => {
    const text = formatBriefAsPlainText({
      brief: briefDraft,
      requirements,
      questions,
      originalMessage,
      isDemonstration,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const handleDownloadPdf = () => {
    downloadBriefAsPdf({
      brief: briefDraft,
      requirements,
      questions,
      originalMessage,
      isDemonstration,
    });
    setPdfDownloaded(true);
    window.setTimeout(() => setPdfDownloaded(false), 2400);
  };

  return (
    <AppShell
      title="Final Preview & Export"
      subtitle="Review, copy, or download the final brief as PDF."
      actions={
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 rounded-full border border-[#E8D8C3] bg-[#FFFDF9] px-5 py-2.5 text-sm font-semibold text-[#292A27] hover:bg-[#F3E8D7] transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#2B6649]" />
                Copied Brief
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-[#B9512D]" />
                Copy Brief
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 rounded-full bg-[#B9512D] px-5 py-2.5 text-sm font-semibold text-[#FFFDF9] shadow-sm hover:bg-[#A04222] transition-colors cursor-pointer"
          >
            {pdfDownloaded ? (
              <>
                <Check className="h-4 w-4" />
                PDF Downloaded
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                Download PDF
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="hidden sm:inline-flex items-center gap-2 rounded-full border border-[#E8D8C3] bg-[#FFFDF9] px-4 py-2.5 text-sm font-semibold text-[#5C5952] hover:bg-[#F3E8D7] transition-colors cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>
        </div>
      }
    >
      {/* Document Sheet */}
      <article className="print-document mx-auto max-w-4xl card-warm rounded-3xl p-6 sm:p-10 space-y-8">
        {/* Document Header */}
        <header className="border-b border-[#E8D8C3] pb-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#B9512D]">
            BriefReady · Project Brief
          </p>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#292A27]">
            {briefDraft.projectName || "Untitled Client Brief"}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#5C5952]">
            {PROJECT_TYPE_LABELS[briefDraft.projectType]} · Prepared{" "}
            {new Date().toLocaleDateString()}
          </p>
        </header>

        {/* 1. Overview & Objectives */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#B9512D]">
            1. Project Overview &amp; Objectives
          </h3>
          <div className="rounded-2xl border border-[#E8D8C3] bg-[#F8F0E3]/55 p-4 space-y-2.5 text-sm text-[#292A27] leading-relaxed">
            <p>
              <span className="font-semibold">Overview: </span>
              {briefDraft.overview || "To be confirmed."}
            </p>
            <p>
              <span className="font-semibold">Objectives: </span>
              {briefDraft.objectives || "To be confirmed."}
            </p>
          </div>
        </section>

        {/* 2. Scope */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#B9512D]">
            2. Scope Boundaries
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-[#B5D7C2] bg-[#E6F2EA]/45 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[#2B6649] mb-2">
                In Scope (Confirmed)
              </p>
              {briefDraft.scopeIn.length > 0 ? (
                <ul className="space-y-1.5 text-sm text-[#292A27] list-disc list-inside">
                  {briefDraft.scopeIn.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs italic text-[#5C5952]">To be confirmed.</p>
              )}
            </div>

            <div className="rounded-2xl border border-[#E7ACA0] bg-[#FCE9E4]/45 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[#A44232] mb-2">
                Out of Scope / Not Requested
              </p>
              {briefDraft.scopeOut.length > 0 ? (
                <ul className="space-y-1.5 text-sm text-[#292A27] list-disc list-inside">
                  {briefDraft.scopeOut.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs italic text-[#5C5952]">
                  None explicitly excluded yet.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* 3. Evidence-Backed Requirements */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#B9512D]">
            3. Requirements &amp; Client Evidence
          </h3>
          {requirements.length > 0 ? (
            <div className="space-y-2.5">
              {requirements.map((req) => (
                <div
                  key={req.id}
                  className="rounded-2xl border border-[#E8D8C3] bg-[#FFFDF9] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <CategoryBadge category={req.category} />
                    <span className="text-sm font-semibold text-[#292A27]">
                      {req.label}
                    </span>
                  </div>
                  {req.clientQuote ? (
                    <span className="inline-flex items-center gap-1.5 font-mono-quote text-xs text-[#5C5952]">
                      <Quote className="h-3 w-3 text-[#B9512D]" />“
                      {req.clientQuote}”
                    </span>
                  ) : (
                    <span className="text-xs italic text-[#A44232]">
                      nothing said
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm italic text-[#5C5952]">
              No requirements recorded yet.
            </p>
          )}
        </section>

        {/* 4. Deliverables Checklist */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#B9512D]">
            4. Deliverables Checklist
          </h3>
          {activeDeliverables.length > 0 ? (
            <ul className="space-y-2">
              {activeDeliverables.map((d) => (
                <li
                  key={d.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E8D8C3] bg-[#F8F0E3]/50 px-4 py-2.5 text-sm"
                >
                  <span className="inline-flex items-center gap-2.5 font-medium text-[#292A27]">
                    <CheckSquare className="h-4 w-4 text-[#B9512D]" />
                    {d.title}
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      d.status === "Confirmed"
                        ? "text-[#2B6649]"
                        : "text-[#945B14]"
                    }`}
                  >
                    {d.status}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm italic text-[#5C5952]">
              No deliverables selected.
            </p>
          )}
        </section>

        {/* 5. Assumptions & Open Decisions */}
        {briefDraft.assumptions.length > 0 && (
          <section className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#B9512D]">
              5. Assumptions &amp; To Be Confirmed
            </h3>
            <ul className="rounded-2xl border border-[#E5C88B] bg-[#FBF0DA]/45 p-4 space-y-1.5 text-sm text-[#292A27] list-disc list-inside">
              {briefDraft.assumptions.map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ul>
          </section>
        )}

        {/* 6. Clarification Questions */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#B9512D]">
            6. Clarification Questions for the Client
          </h3>
          {sortedQuestions.length > 0 ? (
            <ol className="space-y-2.5">
              {sortedQuestions.map((q, idx) => (
                <li
                  key={q.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-2xl border border-[#E8D8C3] bg-[#FFFDF9] px-4 py-3"
                >
                  <span className="text-sm font-semibold text-[#292A27]">
                    {idx + 1}. {q.question}
                  </span>
                  <PriorityBadge priority={q.priority} />
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm italic text-[#5C5952]">
              No clarification questions added.
            </p>
          )}
        </section>

        {/* 7. Appendix: Verbatim Client Message */}
        <section className="border-t border-[#E8D8C3] pt-6 space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#5C5952]">
            Appendix · Original Client Message (Preserved Verbatim)
          </h3>
          <blockquote className="rounded-2xl border border-[#E8D8C3] bg-[#F8F0E3]/65 p-4 font-mono-quote text-xs sm:text-sm text-[#5C5952] whitespace-pre-wrap">
            {originalMessage || "(No original message provided)"}
          </blockquote>
        </section>
      </article>

      <div className="no-print mx-auto max-w-4xl mt-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/clarification-questions"
          className="inline-flex items-center rounded-full border border-[#E8D8C3] bg-[#FFFDF9] px-5 py-2.5 text-sm font-semibold text-[#292A27] hover:bg-[#F3E8D7] transition-colors"
        >
          ← Edit Questions
        </Link>
        <Link
          href="/dashboard"
          className="inline-flex items-center rounded-full border border-[#E8D8C3] bg-[#FFFDF9] px-5 py-2.5 text-sm font-semibold text-[#292A27] hover:bg-[#F3E8D7] transition-colors"
        >
          Return to Workspace
        </Link>
      </div>
    </AppShell>
  );
}
