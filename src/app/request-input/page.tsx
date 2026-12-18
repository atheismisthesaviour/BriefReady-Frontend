"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  ClipboardPaste,
  HelpCircle,
  Loader2,
  Lock,
} from "lucide-react";
import { AppShell } from "@/components/workspace/AppShell";
import { useBriefReady } from "@/context/BriefReadyContext";
import { PROJECT_TYPE_LABELS } from "@/lib/engine/adapter";
import type { ProjectType } from "@/lib/engine/types";
import { ROUND_1_SAMPLE_MESSAGE } from "@/lib/demo-data";

const PROJECT_TYPES: ProjectType[] = [
  "website",
  "web_app",
  "logo_branding",
  "video_media",
  "general",
];

export default function RequestInputPage() {
  const router = useRouter();
  const {
    projectName: savedName,
    projectType: savedType,
    originalMessage: savedMessage,
    isHydrated,
    setRequestMeta,
    submitForAnalysis,
  } = useBriefReady();

  const [name, setName] = useState(
    savedName === "Untitled Client Brief" ? "" : savedName
  );
  const [type, setType] = useState<ProjectType>(savedType);
  const [message, setMessage] = useState(savedMessage);
  const [error, setError] = useState<string | null>(null);
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [showTips, setShowTips] = useState(false);

  useEffect(() => {
    if (!isHydrated) return;
    setName(savedName === "Untitled Client Brief" ? "" : savedName);
    setType(savedType);
    setMessage(savedMessage);
  }, [isHydrated, savedName, savedType, savedMessage]);

  const wordCount = message.trim() ? message.trim().split(/\s+/).length : 0;
  const lineCount = message ? message.split(/\r?\n/).length : 0;

  const handleInsertSample = () => {
    const nextName = name.trim() ? name : "Client Website Request";
    setMessage(ROUND_1_SAMPLE_MESSAGE);
    setName(nextName);
    setType("website");
    setRequestMeta(nextName, "website", ROUND_1_SAMPLE_MESSAGE);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isAnalysing) return;

    if (!message.trim()) {
      setError("Please paste the client's project message first.");
      return;
    }

    setError(null);
    setIsAnalysing(true);

    try {
      setRequestMeta(name, type, message);
      await submitForAnalysis(name, type, message);
      router.push("/analysis-results");
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : "Unable to analyse the request right now. Please try again.";
      setError(msg);
      setIsAnalysing(false);
    }
  };

  return (
    <AppShell
      title="Request Input"
      subtitle="Paste the original client message verbatim."
    >
      <form
        onSubmit={handleSubmit}
        className="card-warm max-w-4xl rounded-3xl p-6 sm:p-8 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="project-name"
              className="block text-sm font-semibold text-[#292A27] mb-1.5"
            >
              Project Name{" "}
              <span className="font-normal text-[#5C5952]">(optional)</span>
            </label>
            <input
              id="project-name"
              type="text"
              value={name}
              disabled={!isHydrated}
              onChange={(e) => {
                setName(e.target.value);
                setRequestMeta(e.target.value, type, message);
              }}
              placeholder="e.g. Studio Website Redesign"
              className="w-full rounded-xl border border-[#E8D8C3] bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-[#292A27] placeholder:text-[#9A9389] focus:border-[#B9512D] focus:outline-none focus:ring-2 focus:ring-[#B9512D]/20"
            />
          </div>

          <div>
            <label
              htmlFor="project-type"
              className="block text-sm font-semibold text-[#292A27] mb-1.5"
            >
              Project Type{" "}
              <span className="font-normal text-[#5C5952]">(optional)</span>
            </label>
            <select
              id="project-type"
              value={type}
              disabled={!isHydrated}
              onChange={(e) => {
                const nextType = e.target.value as ProjectType;
                setType(nextType);
                setRequestMeta(name, nextType, message);
              }}
              className="w-full rounded-xl border border-[#E8D8C3] bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-[#292A27] focus:border-[#B9512D] focus:outline-none focus:ring-2 focus:ring-[#B9512D]/20"
            >
              {PROJECT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {PROJECT_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <label
              htmlFor="client-message"
              className="block text-sm font-semibold text-[#292A27]"
            >
              Client Message <span className="text-[#B9512D]">*</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowTips((v) => !v)}
                aria-expanded={showTips}
                className="inline-flex items-center gap-1 rounded-full border border-[#E8D8C3] bg-[#FFFDF9] px-3 py-1 text-xs font-medium text-[#5C5952] hover:text-[#292A27] transition-colors cursor-pointer"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                Tips
              </button>
              <button
                type="button"
                onClick={handleInsertSample}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E8D8C3] bg-[#F3E8D7] px-3 py-1 text-xs font-semibold text-[#292A27] hover:bg-[#E8D8C3] transition-colors cursor-pointer"
              >
                <ClipboardPaste className="h-3.5 w-3.5 text-[#B9512D]" />
                Insert Sample
              </button>
            </div>
          </div>

          {showTips && (
            <div className="mb-3 rounded-xl border border-[#E8D8C3] bg-[#F8F0E3]/80 px-4 py-2.5 text-xs text-[#5C5952] flex flex-wrap gap-x-5 gap-y-1">
              <span>• Paste chat/email text unedited</span>
              <span>• Keep refusals (“don&apos;t want”) &amp; doubts (“maybe”)</span>
              <span>• Leave vague terms (“modern”, “ASAP”) intact</span>
            </div>
          )}

          <textarea
            id="client-message"
            rows={9}
            value={message}
            disabled={!isHydrated}
            onChange={(e) => {
              setMessage(e.target.value);
              setRequestMeta(name, type, e.target.value);
              if (error && e.target.value.trim()) setError(null);
            }}
            placeholder='Paste the client message here... e.g. "Build a website. It should have a form and my contact details. I will send the logo. Do it quickly, and make it modern."'
            className={`w-full rounded-2xl border bg-[#FFFDF9] p-4 text-sm sm:text-base text-[#292A27] leading-relaxed placeholder:text-[#9A9389] focus:outline-none focus:ring-2 ${
              error
                ? "border-[#A44232] focus:ring-[#A44232]/20"
                : "border-[#E8D8C3] focus:border-[#B9512D] focus:ring-[#B9512D]/20"
            }`}
          />

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5952]">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-[#2B6649]" />
              Kept local in your browser.
            </span>
            <span>
              {wordCount} {wordCount === 1 ? "word" : "words"} · {message.length}{" "}
              chars · {lineCount} {lineCount === 1 ? "line" : "lines"}
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-[#E7ACA0] bg-[#FCE9E4] px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#A44232] flex items-center gap-2"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}
        </div>

        <div className="pt-2 flex justify-end border-t border-[#E8D8C3]">
          <button
            type="submit"
            disabled={isAnalysing || !isHydrated}
            aria-busy={isAnalysing}
            className="inline-flex min-h-11 max-w-full flex-wrap items-center justify-center gap-2 rounded-full bg-[#B9512D] px-5 py-3 text-center text-sm sm:px-7 sm:text-base font-semibold text-[#FFFDF9] shadow-sm hover:bg-[#A04222] disabled:opacity-75 transition-all cursor-pointer"
          >
            {isAnalysing ? (
              <>
                <Loader2 className="h-4 w-4 shrink-0 motion-safe:animate-spin motion-reduce:animate-none" />
                Analysing Request...
              </>
            ) : (
              <>
                Analyse Request
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </AppShell>
  );
}
