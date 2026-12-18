"use client";

import { useState } from "react";
import { Lock, Plus, Sparkles } from "lucide-react";
import type { ProjectType, RequirementCategory } from "@/lib/engine/types";

type SafeChecklistItem = {
  label: string;
  status: RequirementCategory;
};

type AssistantResult = {
  questions: string[];
  missingDetails: string[];
  ideas: string[];
};

export function AssistantPanel({
  projectType,
  checklistLabels,
  onAddQuestion,
}: {
  projectType: ProjectType;
  checklistLabels: SafeChecklistItem[];
  onAddQuestion: (question: string) => void;
}) {
  const [result, setResult] = useState<AssistantResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateSuggestions = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      // Intentionally send only the selected type and structured checklist labels.
      // The original message, project name, quotes, and user-entered text never leave this page.
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectType, checklistLabels }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof payload.error === "string"
            ? payload.error
            : "Suggestions are unavailable right now."
        );
      }

      setResult(payload as AssistantResult);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Suggestions are unavailable right now."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="card-warm rounded-3xl p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B9512D]">
            <Sparkles className="h-3.5 w-3.5" />
            Optional AI assistant
          </div>
          <h2 className="mt-1 text-sm font-bold text-[#292A27]">
            Need a second perspective?
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#5C5952]">
            Get clearer questions, missing-detail checks, and simple creative ideas.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-[#B5D7C2] bg-[#E6F2EA]/65 px-3 py-2.5 text-[11px] leading-relaxed text-[#2B6649]">
        <span className="inline-flex items-center gap-1 font-semibold">
          <Lock className="h-3 w-3" /> Privacy filter
        </span>
        <p className="mt-1">
          Only approved requirement labels and their status are sent. The original
          client message, quotes, names, contact details, and project name are excluded.
        </p>
      </div>

      <button
        type="button"
        onClick={generateSuggestions}
        disabled={loading}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#292A27] px-4 py-2.5 text-sm font-semibold text-[#F8F0E3] transition-colors hover:bg-[#B9512D] disabled:cursor-wait disabled:opacity-60"
      >
        <Sparkles className="h-4 w-4" />
        {loading ? "Preparing suggestions..." : "Generate suggestions"}
      </button>

      {error && (
        <p role="alert" className="rounded-xl border border-[#E7ACA0] bg-[#FCE9E4] px-3 py-2.5 text-xs text-[#A44232]">
          {error}
        </p>
      )}

      {result && (
        <div className="space-y-4" aria-live="polite">
          <p className="text-[11px] font-semibold text-[#945B14]">
            AI-generated suggestions — review them before using.
          </p>

          {result.questions.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-[#292A27]">Clearer questions</h3>
              <ul className="mt-2 space-y-2">
                {result.questions.map((question, index) => (
                  <li key={index} className="rounded-xl border border-[#E8D8C3] bg-[#FFFDF9] p-3">
                    <p className="text-xs leading-relaxed text-[#292A27]">{question}</p>
                    <button
                      type="button"
                      onClick={() => onAddQuestion(question)}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#B9512D] hover:underline"
                    >
                      <Plus className="h-3 w-3" /> Add to my questions
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.missingDetails.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-[#292A27]">Details worth checking</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-[#5C5952]">
                {result.missingDetails.map((item, index) => <li key={index}>{item}</li>)}
              </ul>
            </div>
          )}

          {result.ideas.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-[#292A27]">Creative starting points</h3>
              <ul className="mt-2 space-y-2">
                {result.ideas.map((idea, index) => (
                  <li key={index} className="rounded-xl bg-[#F3E8D7]/75 px-3 py-2.5 text-xs leading-relaxed text-[#5C5952]">
                    {idea}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
