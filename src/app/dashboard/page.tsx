"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  FilePlus2,
  FolderOpen,
  Inbox,
  Info,
  Layers,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/workspace/AppShell";
import { useBriefReady } from "@/context/BriefReadyContext";
import { PROJECT_TYPE_LABELS } from "@/lib/engine/adapter";
import { ROUND_1_SAMPLE_MESSAGE } from "@/lib/demo-data";

export default function DashboardPage() {
  const router = useRouter();
  const {
    projectName,
    projectType,
    originalMessage,
    lastUpdated,
    isDemonstration,
    analysisOutput,
    startNewProject,
    loadRound1Demo,
  } = useBriefReady();

  const hasActiveCustomSession =
    Boolean(originalMessage.trim()) && !isDemonstration;

  const handleStartNew = () => {
    startNewProject();
    router.push("/request-input");
  };

  const handleOpenSample = () => {
    loadRound1Demo();
    router.push("/analysis-results");
  };

  const formattedDate = new Date(lastUpdated).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <AppShell
      title="Workspace"
      subtitle="Start a new brief, resume your active session, or open the sample request."
      actions={
        <button
          type="button"
          onClick={handleStartNew}
          className="inline-flex items-center gap-2 rounded-full bg-[#B9512D] px-6 py-2.5 text-sm font-semibold text-[#FFFDF9] shadow-sm hover:bg-[#A04222] transition-colors cursor-pointer"
        >
          <FilePlus2 className="h-4 w-4" />
          New Project
        </button>
      }
    >
      {/* Compact browser-session notice */}
      <div className="mb-6 rounded-xl border border-[#E5C88B]/80 bg-[#FBF0DA]/65 px-4 py-2.5 flex items-center gap-2.5 text-xs text-[#5C5952]">
        <Info className="h-4 w-4 text-[#945B14] shrink-0" />
        <span>
          <strong className="text-[#945B14]">Session-only storage:</strong>{" "}
          Projects stay in this browser tab until exported.
        </span>
      </div>

      {/* Primary Workspace Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* New Project */}
        <button
          type="button"
          onClick={handleStartNew}
          className="group rounded-3xl border-2 border-dashed border-[#D98262]/65 bg-[#FFFDF9]/80 p-6 text-left flex flex-col justify-between min-h-[210px] hover:border-[#B9512D] hover:bg-[#FFFDF9] transition-all cursor-pointer"
        >
          <div>
            <div className="h-10 w-10 rounded-2xl bg-[#FCE9E4] text-[#B9512D] flex items-center justify-center group-hover:scale-105 transition-transform">
              <FilePlus2 className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-bold text-[#292A27]">
              New Project
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-[#5C5952]">
              Paste a client message to extract confirmed scope and gaps.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#B9512D]">
            Start
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
        </button>

        {/* Active Custom Session OR Compact Empty State */}
        {hasActiveCustomSession ? (
          <article className="card-warm rounded-3xl p-6 flex flex-col justify-between min-h-[210px]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center rounded-full border border-[#B5D7C2] bg-[#E6F2EA] px-2.5 py-0.5 text-[11px] font-semibold text-[#2B6649]">
                  Active Session
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-[#5C5952]">
                  <Calendar className="h-3.5 w-3.5" />
                  {formattedDate}
                </span>
              </div>

              <h2 className="mt-3 text-base font-bold text-[#292A27] line-clamp-1">
                {projectName}
              </h2>
              <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#B9512D]">
                <Layers className="h-3.5 w-3.5" />
                {PROJECT_TYPE_LABELS[projectType]}
              </p>
              <p className="mt-2.5 rounded-xl border border-[#E8D8C3] bg-[#F8F0E3]/70 p-2.5 font-mono-quote text-xs text-[#5C5952] line-clamp-2 whitespace-pre-wrap">
                “{originalMessage}”
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              <Link
                href={analysisOutput ? "/analysis-results" : "/request-input"}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#292A27] px-4 py-1.5 text-xs font-semibold text-[#F8F0E3] hover:bg-[#B9512D] transition-colors"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                Resume
              </Link>
              <button
                type="button"
                onClick={startNewProject}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#5C5952] hover:text-[#A44232] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>
          </article>
        ) : (
          <div className="card-warm-subtle rounded-3xl p-6 flex flex-col justify-center min-h-[210px]">
            <div className="h-10 w-10 rounded-2xl bg-[#F3E8D7] text-[#5C5952] border border-[#E8D8C3] flex items-center justify-center">
              <Inbox className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-bold text-[#292A27]">
              No Active Project
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#5C5952]">
              Start a new project or open the sample request to explore.
            </p>
          </div>
        )}

        {/* Sample Reference Card */}
        <article className="card-warm rounded-3xl p-6 flex flex-col justify-between min-h-[210px]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center rounded-full border border-[#E8D8C3] bg-[#F3E8D7] px-2.5 py-0.5 text-[11px] font-semibold text-[#5C5952]">
                Sample
              </span>
              <span className="text-xs text-[#5C5952]">Website</span>
            </div>

            <h2 className="mt-3 text-base font-bold text-[#292A27]">
              Sample Website Request
            </h2>
            <p className="mt-2.5 rounded-xl border border-[#E8D8C3] bg-[#F8F0E3]/70 p-2.5 font-mono-quote text-xs text-[#5C5952] line-clamp-3">
              “{ROUND_1_SAMPLE_MESSAGE}”
            </p>
          </div>

          <div className="mt-4">
            <button
              type="button"
              onClick={handleOpenSample}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#B9512D] bg-[#FFFDF9] px-4 py-1.5 text-xs font-semibold text-[#B9512D] hover:bg-[#B9512D] hover:text-[#FFFDF9] transition-colors cursor-pointer"
            >
              Open Sample
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </article>
      </div>
    </AppShell>
  );
}
