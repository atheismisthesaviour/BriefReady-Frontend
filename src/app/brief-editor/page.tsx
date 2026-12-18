"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckSquare,
  Edit3,
  Plus,
  Quote,
  Square,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/workspace/AppShell";
import { useBriefReady } from "@/context/BriefReadyContext";
import { PROJECT_TYPE_LABELS } from "@/lib/engine/adapter";
import type { DeliverableItem, ProjectType } from "@/lib/engine/types";

export default function BriefEditorPage() {
  const {
    originalMessage,
    analysisOutput,
    briefDraft,
    updateBriefDraft,
    toggleDeliverable,
    updateDeliverable,
    addDeliverable,
    removeDeliverable,
  } = useBriefReady();

  const [newScopeIn, setNewScopeIn] = useState("");
  const [newScopeOut, setNewScopeOut] = useState("");
  const [newDeliverableTitle, setNewDeliverableTitle] = useState("");
  const [newDeliverableStatus, setNewDeliverableStatus] =
    useState<DeliverableItem["status"]>("To be confirmed");
  const [newAssumption, setNewAssumption] = useState("");

  // Inline editing states
  const [editingScopeInIdx, setEditingScopeInIdx] = useState<number | null>(
    null
  );
  const [editingScopeInVal, setEditingScopeInVal] = useState("");

  const [editingScopeOutIdx, setEditingScopeOutIdx] = useState<number | null>(
    null
  );
  const [editingScopeOutVal, setEditingScopeOutVal] = useState("");

  const [editingDelivId, setEditingDelivId] = useState<string | null>(null);
  const [editingDelivVal, setEditingDelivVal] = useState("");

  const [editingAssumptionIdx, setEditingAssumptionIdx] = useState<
    number | null
  >(null);
  const [editingAssumptionVal, setEditingAssumptionVal] = useState("");

  const confirmedReqs = (analysisOutput?.requirements ?? []).filter(
    (r) => r.category === "confirmed"
  );

  const handleAddScopeIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newScopeIn.trim()) return;
    updateBriefDraft((prev) => ({
      ...prev,
      scopeIn: [...prev.scopeIn, newScopeIn.trim()],
    }));
    setNewScopeIn("");
  };

  const handleAddScopeOut = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newScopeOut.trim()) return;
    updateBriefDraft((prev) => ({
      ...prev,
      scopeOut: [...prev.scopeOut, newScopeOut.trim()],
    }));
    setNewScopeOut("");
  };

  const handleAddDeliverable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeliverableTitle.trim()) return;
    addDeliverable(newDeliverableTitle, newDeliverableStatus);
    setNewDeliverableTitle("");
  };

  const handleAddAssumption = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAssumption.trim()) return;
    updateBriefDraft((prev) => ({
      ...prev,
      assumptions: [...prev.assumptions, newAssumption.trim()],
    }));
    setNewAssumption("");
  };

  const saveScopeInEdit = (idx: number) => {
    if (editingScopeInVal.trim()) {
      updateBriefDraft((prev) => ({
        ...prev,
        scopeIn: prev.scopeIn.map((item, i) =>
          i === idx ? editingScopeInVal.trim() : item
        ),
      }));
    }
    setEditingScopeInIdx(null);
  };

  const saveScopeOutEdit = (idx: number) => {
    if (editingScopeOutVal.trim()) {
      updateBriefDraft((prev) => ({
        ...prev,
        scopeOut: prev.scopeOut.map((item, i) =>
          i === idx ? editingScopeOutVal.trim() : item
        ),
      }));
    }
    setEditingScopeOutIdx(null);
  };

  const saveDeliverableEdit = (id: string) => {
    if (editingDelivVal.trim()) {
      updateDeliverable(id, { title: editingDelivVal.trim() });
    }
    setEditingDelivId(null);
  };

  const saveAssumptionEdit = (idx: number) => {
    if (editingAssumptionVal.trim()) {
      updateBriefDraft((prev) => ({
        ...prev,
        assumptions: prev.assumptions.map((item, i) =>
          i === idx ? editingAssumptionVal.trim() : item
        ),
      }));
    }
    setEditingAssumptionIdx(null);
  };

  return (
    <AppShell
      title="Brief Editor"
      subtitle="Edit overview, scope, deliverables, and open decisions."
      actions={
        <Link
          href="/clarification-questions"
          className="inline-flex items-center gap-2 rounded-full bg-[#B9512D] px-6 py-2.5 text-sm font-semibold text-[#FFFDF9] shadow-sm hover:bg-[#A04222] transition-colors"
        >
          Continue to Questions
          <ArrowRight className="h-4 w-4" />
        </Link>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Editable Brief Sections */}
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Overview & Objectives */}
          <section className="card-warm rounded-3xl p-6 space-y-4">
            <h2 className="text-base sm:text-lg font-bold text-[#292A27] border-b border-[#E8D8C3] pb-3">
              1. Overview &amp; Objectives
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#5C5952] mb-1.5">
                  Project Title
                </label>
                <input
                  type="text"
                  value={briefDraft.projectName}
                  onChange={(e) =>
                    updateBriefDraft((prev) => ({
                      ...prev,
                      projectName: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-[#E8D8C3] bg-[#FFFDF9] px-3.5 py-2.5 text-sm font-semibold text-[#292A27] focus:border-[#B9512D] focus:outline-none focus:ring-2 focus:ring-[#B9512D]/15"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C5952] mb-1.5">
                  Project Type
                </label>
                <select
                  value={briefDraft.projectType}
                  disabled
                  aria-describedby="project-type-help"
                  className="w-full rounded-xl border border-[#E8D8C3] bg-[#F3E8D7] px-3.5 py-2.5 text-sm text-[#292A27] opacity-90"
                >
                  {(Object.keys(PROJECT_TYPE_LABELS) as ProjectType[]).map(
                    (k) => (
                      <option key={k} value={k}>
                        {PROJECT_TYPE_LABELS[k]}
                      </option>
                    )
                  )}
                </select>
                <p id="project-type-help" className="mt-1.5 text-[11px] leading-relaxed text-[#5C5952]">
                  To change the type, return to Request Input and analyse again so the
                  requirements, questions, and brief sections stay aligned.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5C5952] mb-1.5">
                Project Overview
              </label>
              <textarea
                rows={4}
                value={briefDraft.overview}
                onChange={(e) =>
                  updateBriefDraft((prev) => ({
                    ...prev,
                    overview: e.target.value,
                  }))
                }
                placeholder="Summarize only what has been confirmed so far, clearly noting any items that remain To be confirmed..."
                className="w-full rounded-2xl border border-[#E8D8C3] bg-[#FFFDF9] p-4 text-sm text-[#292A27] leading-relaxed focus:border-[#B9512D] focus:outline-none focus:ring-2 focus:ring-[#B9512D]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5C5952] mb-1.5">
                Objectives
              </label>
              <textarea
                rows={3}
                value={briefDraft.objectives}
                onChange={(e) =>
                  updateBriefDraft((prev) => ({
                    ...prev,
                    objectives: e.target.value,
                  }))
                }
                placeholder="Describe the primary business or product goal once open scope decisions are confirmed..."
                className="w-full rounded-2xl border border-[#E8D8C3] bg-[#FFFDF9] p-4 text-sm text-[#292A27] leading-relaxed focus:border-[#B9512D] focus:outline-none focus:ring-2 focus:ring-[#B9512D]/15"
              />
            </div>
          </section>

          {/* 2. Scope */}
          <section className="card-warm rounded-3xl p-6 sm:p-7 space-y-5">
            <h2 className="text-lg font-bold text-[#292A27] border-b border-[#E8D8C3] pb-3">
              2. Scope Boundaries
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* In Scope */}
              <div>
                <h3 className="text-sm font-bold text-[#2B6649] mb-2.5">
                  In Scope (Confirmed)
                </h3>
                <ul className="space-y-2 mb-3">
                  {briefDraft.scopeIn.length === 0 ? (
                    <li className="rounded-xl border border-dashed border-[#B5D7C2] bg-[#E6F2EA]/35 p-3 text-xs italic text-[#5C5952]">
                      No confirmed in-scope items yet. Add confirmed
                      requirements below or log them in Analysis Results.
                    </li>
                  ) : (
                    briefDraft.scopeIn.map((item, idx) => (
                      <li
                        key={idx}
                        className="rounded-xl border border-[#B5D7C2] bg-[#E6F2EA]/60 px-3 py-2 text-xs sm:text-sm text-[#292A27]"
                      >
                        {editingScopeInIdx === idx ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={editingScopeInVal}
                              onChange={(e) =>
                                setEditingScopeInVal(e.target.value)
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  saveScopeInEdit(idx);
                                }
                              }}
                              className="flex-1 rounded-lg border border-[#B9512D] bg-[#FFFDF9] px-2 py-1 text-xs sm:text-sm focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => saveScopeInEdit(idx)}
                              aria-label="Save scope item"
                              className="rounded-lg bg-[#2B6649] p-1 text-white cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-start justify-between gap-2">
                            <span className="leading-snug">{item}</span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingScopeInIdx(idx);
                                  setEditingScopeInVal(item);
                                }}
                                aria-label="Edit scope item"
                                className="text-[#5C5952] hover:text-[#B9512D] p-0.5 cursor-pointer"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateBriefDraft((prev) => ({
                                    ...prev,
                                    scopeIn: prev.scopeIn.filter(
                                      (_, i) => i !== idx
                                    ),
                                  }))
                                }
                                aria-label="Remove scope item"
                                className="text-[#5C5952] hover:text-[#A44232] p-0.5 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </li>
                    ))
                  )}
                </ul>
                <form onSubmit={handleAddScopeIn} className="flex gap-2">
                  <input
                    type="text"
                    value={newScopeIn}
                    onChange={(e) => setNewScopeIn(e.target.value)}
                    placeholder="Add confirmed scope item..."
                    className="flex-1 rounded-xl border border-[#E8D8C3] bg-[#FFFDF9] px-3 py-2 text-xs sm:text-sm focus:border-[#B9512D] focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Add in-scope item"
                    className="inline-flex items-center rounded-xl bg-[#292A27] px-3.5 py-2 text-xs font-semibold text-[#F8F0E3] hover:bg-[#B9512D] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>

              {/* Out of Scope */}
              <div>
                <h3 className="text-sm font-bold text-[#A44232] mb-2.5">
                  Out of Scope / Not Requested
                </h3>
                <ul className="space-y-2 mb-3">
                  {briefDraft.scopeOut.length === 0 ? (
                    <li className="rounded-xl border border-dashed border-[#E7ACA0] bg-[#FCE9E4]/35 p-3 text-xs italic text-[#5C5952]">
                      No exclusions or refusals listed yet. Add explicit client
                      refusals (e.g. “No blog”) below.
                    </li>
                  ) : (
                    briefDraft.scopeOut.map((item, idx) => (
                      <li
                        key={idx}
                        className="rounded-xl border border-[#E7ACA0] bg-[#FCE9E4]/60 px-3 py-2 text-xs sm:text-sm text-[#292A27]"
                      >
                        {editingScopeOutIdx === idx ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={editingScopeOutVal}
                              onChange={(e) =>
                                setEditingScopeOutVal(e.target.value)
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  saveScopeOutEdit(idx);
                                }
                              }}
                              className="flex-1 rounded-lg border border-[#B9512D] bg-[#FFFDF9] px-2 py-1 text-xs sm:text-sm focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => saveScopeOutEdit(idx)}
                              aria-label="Save exclusion"
                              className="rounded-lg bg-[#A44232] p-1 text-white cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-start justify-between gap-2">
                            <span className="leading-snug">{item}</span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingScopeOutIdx(idx);
                                  setEditingScopeOutVal(item);
                                }}
                                aria-label="Edit exclusion"
                                className="text-[#5C5952] hover:text-[#B9512D] p-0.5 cursor-pointer"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateBriefDraft((prev) => ({
                                    ...prev,
                                    scopeOut: prev.scopeOut.filter(
                                      (_, i) => i !== idx
                                    ),
                                  }))
                                }
                                aria-label="Remove exclusion"
                                className="text-[#5C5952] hover:text-[#A44232] p-0.5 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </li>
                    ))
                  )}
                </ul>
                <form onSubmit={handleAddScopeOut} className="flex gap-2">
                  <input
                    type="text"
                    value={newScopeOut}
                    onChange={(e) => setNewScopeOut(e.target.value)}
                    placeholder="Add exclusion or refusal..."
                    className="flex-1 rounded-xl border border-[#E8D8C3] bg-[#FFFDF9] px-3 py-2 text-xs sm:text-sm focus:border-[#B9512D] focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Add out-of-scope item"
                    className="inline-flex items-center rounded-xl bg-[#292A27] px-3.5 py-2 text-xs font-semibold text-[#F8F0E3] hover:bg-[#B9512D] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>
            </div>
          </section>

          {/* 3. Requirements & Deliverables Checklist */}
          <section className="card-warm rounded-3xl p-6 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8D8C3] pb-3">
              <h2 className="text-lg font-bold text-[#292A27]">
                3. Requirements &amp; Deliverables Checklist
              </h2>
              <span className="text-xs text-[#5C5952]">
                Confirmed vs. To be confirmed kept distinct
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5C5952] mb-1.5">
                Requirements Verification Note
              </label>
              <input
                type="text"
                value={briefDraft.requirementsNote}
                onChange={(e) =>
                  updateBriefDraft((prev) => ({
                    ...prev,
                    requirementsNote: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-[#E8D8C3] bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-[#292A27] focus:border-[#B9512D] focus:outline-none"
              />
            </div>

            <div className="space-y-2.5">
              {briefDraft.deliverables.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#E8D8C3] bg-[#F8F0E3]/60 p-4 text-xs sm:text-sm italic text-[#5C5952]">
                  No deliverables added yet. Use the form below to add
                  Confirmed or To-be-confirmed deliverables.
                </div>
              ) : (
                briefDraft.deliverables.map((del) => {
                  const isEditing = editingDelivId === del.id;
                  return (
                    <div
                      key={del.id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
                        del.status === "Confirmed"
                          ? "border-[#B5D7C2] bg-[#E6F2EA]/35"
                          : "border-[#E5C88B] bg-[#FBF0DA]/35"
                      }`}
                    >
                      {isEditing ? (
                        <div className="flex items-center gap-2 flex-1">
                          <input
                            type="text"
                            value={editingDelivVal}
                            onChange={(e) => setEditingDelivVal(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                saveDeliverableEdit(del.id);
                              }
                            }}
                            className="flex-1 rounded-xl border border-[#B9512D] bg-[#FFFDF9] px-3 py-1.5 text-sm focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => saveDeliverableEdit(del.id)}
                            className="rounded-full bg-[#B9512D] px-3.5 py-1.5 text-xs font-semibold text-[#FFFDF9] cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleDeliverable(del.id)}
                          className="flex items-center gap-3 text-left flex-1 cursor-pointer"
                        >
                          {del.included ? (
                            <CheckSquare className="h-4 w-4 text-[#B9512D] shrink-0" />
                          ) : (
                            <Square className="h-4 w-4 text-[#9A9389] shrink-0" />
                          )}
                          <span
                            className={`text-sm font-medium ${
                              del.included
                                ? "text-[#292A27]"
                                : "line-through text-[#9A9389]"
                            }`}
                          >
                            {del.title}
                          </span>
                        </button>
                      )}

                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          aria-label={`Status for ${del.title}`}
                          value={del.status}
                          onChange={(e) =>
                            updateDeliverable(del.id, {
                              status: e.target.value as DeliverableItem["status"],
                            })
                          }
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border focus:outline-none ${
                            del.status === "Confirmed"
                              ? "border-[#B5D7C2] bg-[#E6F2EA] text-[#2B6649]"
                              : "border-[#E5C88B] bg-[#FBF0DA] text-[#945B14]"
                          }`}
                        >
                          <option value="Confirmed">Confirmed</option>
                          <option value="To be confirmed">
                            To be confirmed
                          </option>
                        </select>
                        {!isEditing && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDelivId(del.id);
                              setEditingDelivVal(del.title);
                            }}
                            aria-label={`Edit ${del.title}`}
                            className="text-[#5C5952] hover:text-[#B9512D] p-1 cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeDeliverable(del.id)}
                          aria-label={`Delete ${del.title}`}
                          className="text-[#9A9389] hover:text-[#A44232] p-1 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={handleAddDeliverable}
              className="flex flex-wrap gap-2 pt-2"
            >
              <input
                type="text"
                value={newDeliverableTitle}
                onChange={(e) => setNewDeliverableTitle(e.target.value)}
                placeholder="Add deliverable item..."
                className="flex-1 min-w-[200px] rounded-xl border border-[#E8D8C3] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#B9512D] focus:outline-none"
              />
              <select
                value={newDeliverableStatus}
                onChange={(e) =>
                  setNewDeliverableStatus(
                    e.target.value as DeliverableItem["status"]
                  )
                }
                className="rounded-xl border border-[#E8D8C3] bg-[#FFFDF9] px-3 py-2 text-xs sm:text-sm"
              >
                <option value="Confirmed">Confirmed</option>
                <option value="To be confirmed">To be confirmed</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#292A27] px-4 py-2 text-xs font-semibold text-[#F8F0E3] hover:bg-[#B9512D] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </form>
          </section>

          {/* 4. Assumptions & To Be Confirmed */}
          <section className="card-warm rounded-3xl p-6 sm:p-7 space-y-4">
            <h2 className="text-lg font-bold text-[#292A27] border-b border-[#E8D8C3] pb-3">
              4. Assumptions &amp; Open Decisions (To Be Confirmed)
            </h2>

            <ul className="space-y-2">
              {briefDraft.assumptions.length === 0 ? (
                <li className="rounded-2xl border border-dashed border-[#E5C88B] bg-[#FBF0DA]/35 p-4 text-xs sm:text-sm italic text-[#5C5952]">
                  No open assumptions listed yet. Record unresolved questions
                  here so nothing is silently assumed.
                </li>
              ) : (
                briefDraft.assumptions.map((item, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl border border-[#E5C88B] bg-[#FBF0DA]/65 px-3.5 py-2.5 text-sm text-[#292A27]"
                  >
                    {editingAssumptionIdx === idx ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={editingAssumptionVal}
                          onChange={(e) =>
                            setEditingAssumptionVal(e.target.value)
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              saveAssumptionEdit(idx);
                            }
                          }}
                          className="flex-1 rounded-lg border border-[#B9512D] bg-[#FFFDF9] px-2.5 py-1 text-sm focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => saveAssumptionEdit(idx)}
                          className="rounded-full bg-[#B9512D] px-3 py-1 text-xs font-semibold text-[#FFFDF9] cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-3">
                        <span>{item}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAssumptionIdx(idx);
                              setEditingAssumptionVal(item);
                            }}
                            aria-label="Edit assumption"
                            className="text-[#5C5952] hover:text-[#B9512D] p-0.5 cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateBriefDraft((prev) => ({
                                ...prev,
                                assumptions: prev.assumptions.filter(
                                  (_, i) => i !== idx
                                ),
                              }))
                            }
                            aria-label="Remove assumption"
                            className="text-[#5C5952] hover:text-[#A44232] p-0.5 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                ))
              )}
            </ul>

            <form onSubmit={handleAddAssumption} className="flex gap-2">
              <input
                type="text"
                value={newAssumption}
                onChange={(e) => setNewAssumption(e.target.value)}
                placeholder="e.g. Hosting provider: To be confirmed"
                className="flex-1 rounded-xl border border-[#E8D8C3] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#B9512D] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#292A27] px-4 py-2 text-xs font-semibold text-[#F8F0E3] hover:bg-[#B9512D] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </form>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Link
              href="/analysis-results"
              className="inline-flex items-center rounded-full border border-[#E8D8C3] bg-[#FFFDF9] px-5 py-2.5 text-sm font-semibold text-[#292A27] hover:bg-[#F3E8D7] transition-colors"
            >
              ← Back to Analysis
            </Link>
            <Link
              href="/clarification-questions"
              className="inline-flex items-center gap-2 rounded-full bg-[#B9512D] px-7 py-3 text-sm font-semibold text-[#FFFDF9] shadow-sm hover:bg-[#A04222] transition-colors"
            >
              Continue to Clarification Questions
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Right Reference Sidebar */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-32">
          <div className="card-warm rounded-3xl p-5">
            <h2 className="text-sm font-bold text-[#292A27] mb-2">
              Original Client Wording
            </h2>
            {originalMessage ? (
              <p className="rounded-2xl border border-[#E8D8C3] bg-[#F8F0E3]/70 p-3.5 text-xs sm:text-sm text-[#292A27] leading-relaxed whitespace-pre-wrap">
                {originalMessage}
              </p>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#E8D8C3] bg-[#F8F0E3]/55 p-3.5 text-xs text-[#5C5952]">
                No original client message entered yet.{" "}
                <Link
                  href="/request-input"
                  className="font-semibold text-[#B9512D] underline"
                >
                  Paste a request
                </Link>{" "}
                to keep the source message beside your edits.
              </div>
            )}
          </div>

          <div className="card-warm-subtle rounded-3xl p-5">
            <h2 className="text-sm font-bold text-[#292A27] mb-3">
              Confirmed Evidence ({confirmedReqs.length})
            </h2>
            {confirmedReqs.length === 0 ? (
              <p className="text-xs text-[#5C5952]">
                Confirmed requirements from Analysis Results appear here for
                quick verification while editing.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {confirmedReqs.map((r) => (
                  <li
                    key={r.id}
                    className="rounded-xl border border-[#B5D7C2] bg-[#E6F2EA]/60 p-3 text-xs"
                  >
                    <p className="font-bold text-[#2B6649]">{r.label}</p>
                    {r.clientQuote && (
                      <p className="mt-1 inline-flex items-center gap-1 font-mono-quote text-[#292A27]">
                        <Quote className="h-3 w-3 text-[#B9512D]" />“
                        {r.clientQuote}”
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
