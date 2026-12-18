"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  buildPrivacySafePayload,
  isAnalysisEngineConnected,
  runRequestAnalysis,
  verifyQuoteInMessage,
} from "@/lib/engine/adapter";
import { registerLocalAnalysisEngine } from "@/lib/engine/local-analysis-engine";
import { loadRemoteBriefSession, saveRemoteBriefSession } from "@/lib/supabase-session";
import type {
  AnalysisOutput,
  BriefDraft,
  ClarificationQuestion,
  DeliverableItem,
  ExtractedRequirement,
  PriorityLevel,
  ProjectType,
  RequirementCategory,
} from "@/lib/engine/types";
import {
  ROUND_1_DEMO_ANALYSIS,
  ROUND_1_DEMO_BRIEF,
  ROUND_1_DEMO_QUESTIONS,
  ROUND_1_PROJECT_NAME,
  ROUND_1_SAMPLE_MESSAGE,
} from "@/lib/demo-data";

const STORAGE_KEY = "briefready_active_session_v1";

interface SessionState {
  projectName: string;
  projectType: ProjectType;
  originalMessage: string;
  analysisOutput: AnalysisOutput | null;
  briefDraft: BriefDraft;
  questions: ClarificationQuestion[];
  isDemonstration: boolean;
  lastUpdated: string;
}

const createEmptyBrief = (
  projectName = "Untitled Client Brief",
  projectType: ProjectType = "website"
): BriefDraft => ({
  projectName,
  projectType,
  overview: "",
  objectives: "",
  scopeIn: [],
  scopeOut: [],
  requirementsNote:
    "Confirmed requirements are strictly grounded in the client's original wording. Unsettled items are marked To be confirmed.",
  deliverables: [],
  assumptions: [],
});

const INITIAL_STATE: SessionState = {
  projectName: "Untitled Client Brief",
  projectType: "website",
  originalMessage: "",
  analysisOutput: null,
  briefDraft: createEmptyBrief(),
  questions: [],
  isDemonstration: false,
  lastUpdated: new Date().toISOString(),
};

interface BriefReadyContextValue extends SessionState {
  isHydrated: boolean;
  engineConnected: boolean;
  startNewProject: () => void;
  loadRound1Demo: () => void;
  setRequestMeta: (name: string, type: ProjectType, message: string) => void;
  submitForAnalysis: (
    name: string,
    type: ProjectType,
    message: string
  ) => Promise<AnalysisOutput>;
  addManualRequirement: (item: {
    label: string;
    summary: string;
    category: RequirementCategory;
    clientQuote: string | null;
    reason?: string;
  }) => void;
  removeRequirement: (id: string) => void;
  updateBriefDraft: (updater: (prev: BriefDraft) => BriefDraft) => void;
  toggleDeliverable: (id: string) => void;
  updateDeliverable: (
    id: string,
    patch: Partial<Pick<DeliverableItem, "title" | "status">>
  ) => void;
  addDeliverable: (title: string, status: DeliverableItem["status"]) => void;
  removeDeliverable: (id: string) => void;
  addQuestion: (
    question: string,
    priority: PriorityLevel,
    relatedLabel?: string,
    source?: "user" | "suggested_ai"
  ) => void;
  updateQuestion: (
    id: string,
    patch: Partial<Pick<ClarificationQuestion, "question" | "priority">>
  ) => void;
  deleteQuestion: (id: string) => void;
}

const BriefReadyContext = createContext<BriefReadyContextValue | null>(null);

const TRIVIAL_NAMES = new Set([
  "hi",
  "hey",
  "hello",
  "hola",
  "yo",
  "test",
  "testing",
  "asdf",
  "na",
  "n/a",
]);

function isTrivialProjectName(name: string): boolean {
  const cleaned = name.trim().toLowerCase();
  if (cleaned.length < 3) return true;
  return TRIVIAL_NAMES.has(cleaned);
}

function deriveBriefFromAnalysis(
  rawUserProjectName: string,
  projectType: ProjectType,
  analysis: AnalysisOutput
): BriefDraft {
  const trimmedUserName = rawUserProjectName.trim();
  const effectiveUserName = isTrivialProjectName(trimmedUserName)
    ? ""
    : trimmedUserName;

  if (analysis.briefDraft) {
    return {
      ...analysis.briefDraft,
      projectName:
        effectiveUserName ||
        analysis.briefDraft.projectName ||
        "Untitled Client Brief",
      projectType,
      deliverables:
        analysis.briefDraft.deliverables.length > 0
          ? analysis.briefDraft.deliverables
          : analysis.deliverables,
    };
  }

  const confirmed = analysis.requirements.filter(
    (r) => r.category === "confirmed"
  );
  const unclearOrMissing = analysis.requirements.filter(
    (r) => r.category !== "confirmed"
  );

  return {
    projectName: effectiveUserName || "Untitled Client Brief",
    projectType,
    overview:
      confirmed.length > 0
        ? `Draft brief grounded in ${confirmed.length} confirmed requirement(s) from the client's message.`
        : "",
    objectives: "",
    scopeIn: confirmed.map((r) => `${r.label} ("${r.clientQuote}")`),
    scopeOut: analysis.notRequestedItems,
    requirementsNote:
      "Confirmed requirements trace directly to the client's original wording. Unresolved items remain marked To be confirmed.",
    deliverables: analysis.deliverables,
    assumptions: unclearOrMissing.map((r) => `${r.label}: To be confirmed`),
  };
}

export function BriefReadyProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  registerLocalAnalysisEngine();
  const [state, setState] = useState<SessionState>(INITIAL_STATE);
  const [isHydrated, setIsHydrated] = useState(false);
  const [remoteReady, setRemoteReady] = useState(false);
  const submissionSeqRef = useRef(0);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      try {
        const raw = window.sessionStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as SessionState;
          if (parsed && typeof parsed.originalMessage === "string") {
            setState(parsed);
          }
        }
      } catch {
        // Ignore corrupt sessionStorage entries
      } finally {
        setIsHydrated(true);
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    let active = true;
    loadRemoteBriefSession<SessionState>()
      .then((remote) => {
        if (active && remote && typeof remote.originalMessage === "string") {
          setState(remote);
        }
      })
      .catch(() => {
        // Keep the local session available if cloud restore is unavailable.
      })
      .finally(() => {
        if (active) setRemoteReady(true);
      });
    return () => {
      active = false;
    };
  }, [isHydrated]);

  useEffect(() => {
    if (!isHydrated || !remoteReady) return;
    const timer = window.setTimeout(() => {
      saveRemoteBriefSession(state).catch(() => {
        // Local session remains usable when cloud save is unavailable.
      });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [state, isHydrated, remoteReady]);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, isHydrated]);

  const startNewProject = useCallback(() => {
    setState({
      ...INITIAL_STATE,
      lastUpdated: new Date().toISOString(),
    });
  }, []);

  const loadRound1Demo = useCallback(() => {
    setState({
      projectName: ROUND_1_PROJECT_NAME,
      projectType: "website",
      originalMessage: ROUND_1_SAMPLE_MESSAGE,
      analysisOutput: ROUND_1_DEMO_ANALYSIS,
      briefDraft: ROUND_1_DEMO_BRIEF,
      questions: ROUND_1_DEMO_QUESTIONS,
      isDemonstration: true,
      lastUpdated: new Date().toISOString(),
    });
  }, []);

  const setRequestMeta = useCallback(
    (name: string, type: ProjectType, message: string) => {
      setState((prev) => ({
        ...prev,
        projectName: name,
        projectType: type,
        originalMessage: message,
        briefDraft: {
          ...prev.briefDraft,
          projectName: name || "Untitled Client Brief",
          projectType: type,
        },
        lastUpdated: new Date().toISOString(),
      }));
    },
    []
  );

  const submitForAnalysis = useCallback(
    async (
      name: string,
      type: ProjectType,
      message: string
    ): Promise<AnalysisOutput> => {
      registerLocalAnalysisEngine();
      const requestSeq = ++submissionSeqRef.current;

      // Preserve exact original wording — never trim/alter internal client message
      const output = await runRequestAnalysis(message, type);

      // Ignore stale responses if a newer submission started
      if (requestSeq !== submissionSeqRef.current) {
        return output;
      }

      if (
        output.engineState !== "connected" &&
        output.engineState !== "demonstration"
      ) {
        throw new Error("Analysis engine is not available.");
      }

      const generatedBrief = deriveBriefFromAnalysis(
        name,
        output.projectType,
        output
      );

      setState({
        projectName: generatedBrief.projectName,
        projectType: output.projectType,
        originalMessage: message,
        analysisOutput: output,
        briefDraft: generatedBrief,
        questions: output.suggestedQuestions,
        isDemonstration: false,
        lastUpdated: new Date().toISOString(),
      });

      return output;
    },
    []
  );

  const addManualRequirement = useCallback(
    (item: {
      label: string;
      summary: string;
      category: RequirementCategory;
      clientQuote: string | null;
      reason?: string;
    }) => {
      setState((prev) => {
        const quoteVerified = verifyQuoteInMessage(
          prev.originalMessage,
          item.clientQuote
        );
        // Enforce quote verification invariant: Confirmed must exist in original message
        const effectiveCategory: RequirementCategory =
          item.category === "confirmed" && !quoteVerified
            ? "unclear"
            : item.category;

        const newReq: ExtractedRequirement = {
          id: `manual-${Date.now()}`,
          label: item.label.trim(),
          summary: item.summary.trim(),
          category: effectiveCategory,
          clientQuote: item.clientQuote,
          quoteVerified,
          origin: "manual",
          reason:
            item.category === "confirmed" && !quoteVerified
              ? "Marked Unclear because the cited phrase was not found verbatim in the client's message."
              : item.reason,
        };

        const currentReqs = prev.analysisOutput?.requirements ?? [];
        const updatedReqs = [...currentReqs, newReq];

        const baseAnalysis: AnalysisOutput = prev.analysisOutput ?? {
          engineState: "not_connected",
          analyzedAt: new Date().toISOString(),
          projectType: prev.projectType,
          requirements: [],
          deliverables: [],
          suggestedQuestions: [],
          notRequestedItems: [],
          privacySafeLabelsPayload: buildPrivacySafePayload(
            prev.projectType,
            []
          ),
        };

        const updatedAnalysis: AnalysisOutput = {
          ...baseAnalysis,
          requirements: updatedReqs,
          privacySafeLabelsPayload: buildPrivacySafePayload(
            prev.projectType,
            updatedReqs
          ),
        };

        const updatedScopeIn =
          effectiveCategory === "confirmed"
            ? [
                ...prev.briefDraft.scopeIn,
                `${newReq.label}${newReq.clientQuote ? ` ("${newReq.clientQuote}")` : ""}`,
              ]
            : prev.briefDraft.scopeIn;

        const updatedAssumptions =
          effectiveCategory !== "confirmed"
            ? [...prev.briefDraft.assumptions, `${newReq.label}: To be confirmed`]
            : prev.briefDraft.assumptions;

        return {
          ...prev,
          analysisOutput: updatedAnalysis,
          briefDraft: {
            ...prev.briefDraft,
            scopeIn: updatedScopeIn,
            assumptions: updatedAssumptions,
          },
          lastUpdated: new Date().toISOString(),
        };
      });
    },
    []
  );

  const removeRequirement = useCallback((id: string) => {
    setState((prev) => {
      if (!prev.analysisOutput) return prev;
      const updatedReqs = prev.analysisOutput.requirements.filter(
        (r) => r.id !== id
      );
      return {
        ...prev,
        analysisOutput: {
          ...prev.analysisOutput,
          requirements: updatedReqs,
          privacySafeLabelsPayload: buildPrivacySafePayload(
            prev.projectType,
            updatedReqs
          ),
        },
        lastUpdated: new Date().toISOString(),
      };
    });
  }, []);

  const updateBriefDraft = useCallback(
    (updater: (prev: BriefDraft) => BriefDraft) => {
      setState((prev) => {
        const nextBrief = updater(prev.briefDraft);
        return {
          ...prev,
          projectName: nextBrief.projectName,
          projectType: nextBrief.projectType,
          briefDraft: nextBrief,
          lastUpdated: new Date().toISOString(),
        };
      });
    },
    []
  );

  const toggleDeliverable = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      briefDraft: {
        ...prev.briefDraft,
        deliverables: prev.briefDraft.deliverables.map((d) =>
          d.id === id ? { ...d, included: !d.included } : d
        ),
      },
      lastUpdated: new Date().toISOString(),
    }));
  }, []);

  const updateDeliverable = useCallback(
    (
      id: string,
      patch: Partial<Pick<DeliverableItem, "title" | "status">>
    ) => {
      setState((prev) => ({
        ...prev,
        briefDraft: {
          ...prev.briefDraft,
          deliverables: prev.briefDraft.deliverables.map((d) =>
            d.id === id ? { ...d, ...patch } : d
          ),
        },
        lastUpdated: new Date().toISOString(),
      }));
    },
    []
  );

  const addDeliverable = useCallback(
    (title: string, status: DeliverableItem["status"]) => {
      if (!title.trim()) return;
      setState((prev) => ({
        ...prev,
        briefDraft: {
          ...prev.briefDraft,
          deliverables: [
            ...prev.briefDraft.deliverables,
            {
              id: `del-${Date.now()}`,
              title: title.trim(),
              status,
              included: true,
            },
          ],
        },
        lastUpdated: new Date().toISOString(),
      }));
    },
    []
  );

  const removeDeliverable = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      briefDraft: {
        ...prev.briefDraft,
        deliverables: prev.briefDraft.deliverables.filter((d) => d.id !== id),
      },
      lastUpdated: new Date().toISOString(),
    }));
  }, []);

  const addQuestion = useCallback(
    (
      question: string,
      priority: PriorityLevel,
      relatedLabel?: string,
      source: "user" | "suggested_ai" = "user"
    ) => {
      if (!question.trim()) return;
      setState((prev) => ({
        ...prev,
        questions: [
          ...prev.questions,
          {
            id: `q-${Date.now()}`,
            question: question.trim(),
            priority,
            source,
            relatedLabel,
          },
        ],
        lastUpdated: new Date().toISOString(),
      }));
    },
    []
  );

  const updateQuestion = useCallback(
    (
      id: string,
      patch: Partial<Pick<ClarificationQuestion, "question" | "priority">>
    ) => {
      setState((prev) => ({
        ...prev,
        questions: prev.questions.map((q) =>
          q.id === id ? { ...q, ...patch } : q
        ),
        lastUpdated: new Date().toISOString(),
      }));
    },
    []
  );

  const deleteQuestion = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      questions: prev.questions.filter((q) => q.id !== id),
      lastUpdated: new Date().toISOString(),
    }));
  }, []);

  return (
    <BriefReadyContext.Provider
      value={{
        ...state,
        isHydrated: isHydrated && remoteReady,
        engineConnected: isAnalysisEngineConnected(),
        startNewProject,
        loadRound1Demo,
        setRequestMeta,
        submitForAnalysis,
        addManualRequirement,
        removeRequirement,
        updateBriefDraft,
        toggleDeliverable,
        updateDeliverable,
        addDeliverable,
        removeDeliverable,
        addQuestion,
        updateQuestion,
        deleteQuestion,
      }}
    >
      {children}
    </BriefReadyContext.Provider>
  );
}

export function useBriefReady() {
  const ctx = useContext(BriefReadyContext);
  if (!ctx) {
    throw new Error("useBriefReady must be used inside BriefReadyProvider");
  }
  return ctx;
}
