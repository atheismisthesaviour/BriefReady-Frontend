"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  FileEdit,
  FileInput,
  FolderKanban,
  HelpCircle,
  LayoutDashboard,
  Plus,
  SearchCheck,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { useBriefReady } from "@/context/BriefReadyContext";

const WORKFLOW_STEPS = [
  {
    href: "/request-input",
    label: "Request Input",
    stepNumber: "01",
    icon: FileInput,
  },
  {
    href: "/analysis-results",
    label: "Analysis",
    stepNumber: "02",
    icon: SearchCheck,
  },
  {
    href: "/brief-editor",
    label: "Brief Editor",
    stepNumber: "03",
    icon: FileEdit,
  },
  {
    href: "/clarification-questions",
    label: "Questions",
    stepNumber: "04",
    icon: HelpCircle,
  },
  {
    href: "/final-preview",
    label: "Final Export",
    stepNumber: "05",
    icon: FileCheck2,
  },
];

export function AppShell({
  title,
  subtitle,
  children,
  actions,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
}) {
  const pathname = usePathname();
  const {
    projectName,
    originalMessage,
    analysisOutput,
    briefDraft,
    questions,
    startNewProject,
  } = useBriefReady();

  const [mobileStepsOpen, setMobileStepsOpen] = useState(false);

  const isDashboard = pathname === "/dashboard";
  const currentStepIndex = WORKFLOW_STEPS.findIndex((s) => s.href === pathname);
  const currentStep =
    currentStepIndex >= 0 ? WORKFLOW_STEPS[currentStepIndex] : null;

  // Determine real completion status for each of the 5 workflow steps
  const stepCompleted: boolean[] = [
    Boolean(originalMessage.trim()),
    Boolean(
      analysisOutput &&
        (analysisOutput.requirements.length > 0 ||
          analysisOutput.engineState === "connected" ||
          analysisOutput.engineState === "demonstration")
    ),
    Boolean(
      briefDraft.overview.trim() ||
        briefDraft.scopeIn.length > 0 ||
        briefDraft.deliverables.length > 0
    ),
    questions.length > 0,
    false,
  ];

  const getStepState = (index: number): "active" | "completed" | "pending" => {
    if (currentStepIndex === index) return "active";
    if (stepCompleted[index] || currentStepIndex > index) return "completed";
    return "pending";
  };

  return (
    <div className="min-h-screen bg-[#F8F0E3] text-[#292A27] flex flex-col">
      {/* Compact Top Utility Header */}
      <header className="no-print sticky top-0 z-40 border-b border-[#E8D8C3] bg-[#F8F0E3]/92 backdrop-blur-md">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <BrandLogo href="/" size="sm" />
            <span className="hidden md:inline-block h-5 w-px bg-[#E8D8C3]" />
            <span className="hidden md:inline-flex items-center gap-2 rounded-full border border-[#E8D8C3] bg-[#FFFDF9]/80 px-3 py-1 text-xs font-semibold text-[#5C5952] truncate max-w-[280px]">
              <FolderKanban className="h-3.5 w-3.5 text-[#B9512D] shrink-0" />
              <span className="truncate">{projectName}</span>
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/request-input"
              onClick={startNewProject}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#B9512D] px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#FFFDF9] shadow-sm hover:bg-[#A04222] transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              New Project
            </Link>
          </div>
        </div>

        {/* Tablet & Mobile Collapsible Step Navigation */}
        <div className="lg:hidden border-t border-[#E8D8C3]/80 bg-[#FFFDF9]/85 px-4 sm:px-6 py-2.5">
          <button
            type="button"
            onClick={() => setMobileStepsOpen((v) => !v)}
            aria-expanded={mobileStepsOpen}
            className="w-full flex items-center justify-between gap-3 text-left text-xs font-semibold text-[#292A27] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#B9512D]" />
              {isDashboard
                ? "Workspace Overview"
                : currentStep
                ? `Step ${currentStep.stepNumber} · ${currentStep.label}`
                : "Workflow Steps"}
            </span>
            <span className="inline-flex items-center gap-1 text-[#5C5952]">
              {mobileStepsOpen ? "Hide steps" : "All steps"}
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${
                  mobileStepsOpen ? "rotate-180" : ""
                }`}
              />
            </span>
          </button>

          {mobileStepsOpen && (
            <nav
              aria-label="Mobile workflow navigation"
              className="mt-3 pt-2.5 border-t border-[#E8D8C3]/70 space-y-1.5"
            >
              <Link
                href="/dashboard"
                onClick={() => setMobileStepsOpen(false)}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                  isDashboard
                    ? "bg-[#B9512D] text-[#FFFDF9]"
                    : "text-[#5C5952] hover:bg-[#F3E8D7]"
                }`}
              >
                <LayoutDashboard className="h-4 w-4 shrink-0" />
                <span>Workspace Overview</span>
              </Link>

              {WORKFLOW_STEPS.map((step, index) => {
                const Icon = step.icon;
                const state = getStepState(index);
                return (
                  <Link
                    key={step.href}
                    href={step.href}
                    onClick={() => setMobileStepsOpen(false)}
                    className={`flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                      state === "active"
                        ? "bg-[#B9512D] text-[#FFFDF9]"
                        : state === "completed"
                        ? "bg-[#E6F2EA]/75 text-[#2B6649]"
                        : "text-[#5C5952] hover:bg-[#F3E8D7]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      {state === "completed" ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                      ) : (
                        <Icon className="h-4 w-4 shrink-0" />
                      )}
                      <span>
                        {step.stepNumber}. {step.label}
                      </span>
                    </span>
                    <span className="text-[10px] uppercase tracking-wider opacity-80">
                      {state === "active"
                        ? "Current"
                        : state === "completed"
                        ? "Done"
                        : "Pending"}
                    </span>
                  </Link>
                );
              })}
            </nav>
          )}
        </div>
      </header>

      {/* Two-Panel Workspace Body */}
      <div className="flex-1 mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
        {/* Left Panel — Subtle Vertical Workflow Sidebar (Desktop) */}
        <aside
          aria-label="Workflow sidebar"
          className="no-print hidden lg:flex lg:w-64 shrink-0 flex-col gap-5 sticky top-24"
        >
          {/* Workspace Overview Link */}
          <div className="rounded-2xl border border-[#E8D8C3] bg-[#FFFDF9]/80 p-2.5 shadow-[0_8px_24px_-16px_rgba(41,42,39,0.08)]">
            <Link
              href="/dashboard"
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${
                isDashboard
                  ? "bg-[#B9512D] text-[#FFFDF9] shadow-xs"
                  : "text-[#5C5952] hover:bg-[#F3E8D7]/70 hover:text-[#292A27]"
              }`}
            >
              <LayoutDashboard className="h-4 w-4 shrink-0" />
              <span>Workspace</span>
            </Link>

            <div className="my-2.5 border-t border-[#E8D8C3]/70" />

            <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-[#8C8478]">
              Brief Workflow
            </p>

            {/* Five Vertically Arranged Workflow Sections */}
            <nav aria-label="BriefReady workflow steps">
              <ol className="space-y-1">
                {WORKFLOW_STEPS.map((step, index) => {
                  const Icon = step.icon;
                  const state = getStepState(index);

                  return (
                    <li key={step.href}>
                      <Link
                        href={step.href}
                        className={`group flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${
                          state === "active"
                            ? "bg-[#B9512D] text-[#FFFDF9] shadow-xs"
                            : state === "completed"
                            ? "text-[#2B6649] hover:bg-[#E6F2EA]/70"
                            : "text-[#5C5952] hover:bg-[#F3E8D7]/70 hover:text-[#292A27]"
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <span
                            className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                              state === "active"
                                ? "bg-[#FFFDF9]/20 text-[#FFFDF9]"
                                : state === "completed"
                                ? "bg-[#E6F2EA] text-[#2B6649]"
                                : "bg-[#F3E8D7]/80 text-[#5C5952] group-hover:text-[#292A27]"
                            }`}
                          >
                            {state === "completed" ? (
                              <CheckCircle2 className="h-4 w-4" />
                            ) : (
                              <Icon className="h-4 w-4" />
                            )}
                          </span>
                          <span className="truncate">{step.label}</span>
                        </span>

                        <span
                          className={`text-[11px] font-medium shrink-0 ${
                            state === "active"
                              ? "text-[#F8F0E3]/90"
                              : state === "completed"
                              ? "text-[#2B6649]/80"
                              : "text-[#9A9389]"
                          }`}
                        >
                          {step.stepNumber}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </nav>
          </div>
        </aside>

        {/* Right Panel — Spacious Main Working Area */}
        <main
          key={pathname}
          className="flex-1 min-w-0 w-full animate-workspace-enter"
        >
          <div className="no-print mb-6 pb-5 border-b border-[#E8D8C3]/85 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              {currentStep && (
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#B9512D] mb-1">
                  Step {currentStep.stepNumber} of 05
                </p>
              )}
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#292A27]">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1.5 text-sm sm:text-base text-[#5C5952] max-w-3xl leading-relaxed">
                  {subtitle}
                </p>
              )}
            </div>
            {actions && (
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {actions}
              </div>
            )}
          </div>

          {children}
        </main>
      </div>
    </div>
  );
}
