"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Copy,
  Edit3,
  Lock,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/workspace/AppShell";
import { PriorityBadge } from "@/components/shared/StatusBadge";
import { useBriefReady } from "@/context/BriefReadyContext";
import type { ClarificationQuestion, PriorityLevel } from "@/lib/engine/types";
import { formatQuestionsForClient } from "@/lib/export-utils";

const PRIORITIES: Array<{
  level: PriorityLevel;
  hint: string;
}> = [
  { level: "High", hint: "Blocks scope, deliverables, or timeline" },
  { level: "Medium", hint: "Needed before build milestone" },
  { level: "Low", hint: "Preference or nice-to-have detail" },
];

export default function ClarificationQuestionsPage() {
  const {
    questions,
    addQuestion,
    updateQuestion,
    deleteQuestion,
  } = useBriefReady();

  const [newQuestion, setNewQuestion] = useState("");
  const [newPriority, setNewPriority] = useState<PriorityLevel>("High");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [copied, setCopied] = useState(false);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.trim()) return;
    addQuestion(newQuestion, newPriority);
    setNewQuestion("");
  };

  const startEdit = (q: ClarificationQuestion) => {
    setEditingId(q.id);
    setEditingText(q.question);
  };

  const saveEdit = (id: string) => {
    if (editingText.trim()) {
      updateQuestion(id, { question: editingText.trim() });
    }
    setEditingId(null);
    setEditingText("");
  };

  const handleCopyClientQuestions = async () => {
    const text = formatQuestionsForClient(questions);
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored if clipboard permission denied
    }
  };

  return (
    <AppShell
      title="Clarification Questions"
      subtitle="Edit, prioritise, and copy client questions."
      actions={
        <Link
          href="/final-preview"
          className="inline-flex items-center gap-2 rounded-full bg-[#B9512D] px-6 py-2.5 text-sm font-semibold text-[#FFFDF9] shadow-sm hover:bg-[#A04222] transition-colors"
        >
          Continue to Final Preview
          <ArrowRight className="h-4 w-4" />
        </Link>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Priority-grouped Questions & Add Form */}
        <div className="lg:col-span-8 space-y-6">
          {/* Add Question Card */}
          <form
            onSubmit={handleAdd}
            className="card-warm rounded-3xl p-5 sm:p-6 space-y-3"
          >
            <h2 className="text-base font-bold text-[#292A27]">
              Add a Clarification Question
            </h2>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                placeholder="e.g. How many pages should the website include?"
                className="flex-1 rounded-xl border border-[#E8D8C3] bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-[#292A27] focus:border-[#B9512D] focus:outline-none"
              />
              <select
                aria-label="Question priority"
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as PriorityLevel)}
                className="rounded-xl border border-[#E8D8C3] bg-[#FFFDF9] px-3.5 py-2.5 text-sm font-medium text-[#292A27]"
              >
                <option value="High">High Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="Low">Low Priority</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#B9512D] px-5 py-2.5 text-sm font-semibold text-[#FFFDF9] hover:bg-[#A04222] transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Add
              </button>
            </div>
          </form>

          {/* Priority Buckets */}
          {PRIORITIES.map(({ level: priority, hint }) => {
            const bucket = questions.filter((q) => q.priority === priority);
            return (
              <section key={priority} className="card-warm rounded-3xl p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E8D8C3]">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <PriorityBadge priority={priority} />
                    <span className="text-sm font-bold text-[#292A27]">
                      {priority} ({bucket.length})
                    </span>
                    <span className="text-xs text-[#5C5952]">· {hint}</span>
                  </div>
                </div>

                {bucket.length === 0 ? (
                  <p className="mt-4 text-xs sm:text-sm italic text-[#5C5952]">
                    No {priority.toLowerCase()}-priority questions right now.
                  </p>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {bucket.map((q) => {
                      const isEditing = editingId === q.id;
                      return (
                        <li
                          key={q.id}
                          className="rounded-2xl border border-[#E8D8C3] bg-[#F8F0E3]/60 p-4"
                        >
                          {isEditing ? (
                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="text"
                                value={editingText}
                                onChange={(e) => setEditingText(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    saveEdit(q.id);
                                  }
                                }}
                                className="flex-1 rounded-xl border border-[#B9512D] bg-[#FFFDF9] px-3 py-2 text-sm text-[#292A27] focus:outline-none"
                              />
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => saveEdit(q.id)}
                                  className="rounded-full bg-[#B9512D] px-4 py-1.5 text-xs font-semibold text-[#FFFDF9] cursor-pointer"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingId(null)}
                                  className="rounded-full border border-[#E8D8C3] bg-[#FFFDF9] px-3.5 py-1.5 text-xs font-semibold text-[#5C5952] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="space-y-1">
                                <p className="text-sm sm:text-base font-semibold text-[#292A27]">
                                  {q.question}
                                </p>
                                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#5C5952]">
                                  <span className="rounded-full bg-[#FFFDF9] border border-[#E8D8C3] px-2 py-0.5">
                                    Source: {q.source}
                                  </span>
                                  {q.relatedLabel && (
                                    <span>Topic: {q.relatedLabel}</span>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <select
                                  aria-label={`Priority for ${q.question}`}
                                  value={q.priority}
                                  onChange={(e) =>
                                    updateQuestion(q.id, {
                                      priority: e.target.value as PriorityLevel,
                                    })
                                  }
                                  className="rounded-lg border border-[#E8D8C3] bg-[#FFFDF9] px-2 py-1 text-xs font-medium text-[#292A27]"
                                >
                                  <option value="High">High</option>
                                  <option value="Medium">Medium</option>
                                  <option value="Low">Low</option>
                                </select>
                                <button
                                  type="button"
                                  onClick={() => startEdit(q)}
                                  aria-label="Edit question"
                                  className="rounded-lg border border-[#E8D8C3] bg-[#FFFDF9] p-1.5 text-[#5C5952] hover:text-[#B9512D] cursor-pointer"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteQuestion(q.id)}
                                  aria-label="Delete question"
                                  className="rounded-lg border border-[#E8D8C3] bg-[#FFFDF9] p-1.5 text-[#5C5952] hover:text-[#A44232] cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Link
              href="/brief-editor"
              className="inline-flex items-center rounded-full border border-[#E8D8C3] bg-[#FFFDF9] px-5 py-2.5 text-sm font-semibold text-[#292A27] hover:bg-[#F3E8D7] transition-colors"
            >
              ← Back to Brief Editor
            </Link>
            <Link
              href="/final-preview"
              className="inline-flex items-center gap-2 rounded-full bg-[#B9512D] px-7 py-3 text-sm font-semibold text-[#FFFDF9] shadow-sm hover:bg-[#A04222] transition-colors"
            >
              Continue to Final Preview &amp; Export
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Right: Client-Ready Copy Preview & Optional AI Privacy Notice */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-32">
          <div className="card-warm rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#292A27]">
                Ready-to-Send Client Message
              </h2>
              <button
                type="button"
                disabled={questions.length === 0}
                onClick={handleCopyClientQuestions}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#292A27] px-3.5 py-1.5 text-xs font-semibold text-[#F8F0E3] hover:bg-[#B9512D] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>

            <pre className="whitespace-pre-wrap rounded-2xl border border-[#E8D8C3] bg-[#F8F0E3]/70 p-3.5 font-sans text-xs text-[#292A27] leading-relaxed">
              {questions.length > 0
                ? formatQuestionsForClient(questions)
                : "Add questions on the left to preview a polite, ready-to-send client message."}
            </pre>
          </div>

          <div className="card-warm-subtle rounded-2xl px-4 py-3 flex items-center justify-between gap-2 text-xs text-[#5C5952]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Sparkles className="h-3.5 w-3.5 text-[#B9512D]" />
              AI suggestions: Not connected
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-[#2B6649]">
              <Lock className="h-3 w-3" />
              Labels only
            </span>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
