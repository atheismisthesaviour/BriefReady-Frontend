export const PROJECT_TYPES = [
  "website",
  "web_app",
  "logo_branding",
  "video_media",
  "general",
] as const;

export type ProjectType = (typeof PROJECT_TYPES)[number];

export type RequirementCategory = "confirmed" | "unclear" | "missing";

export type PriorityLevel = "High" | "Medium" | "Low";

export type RequirementOrigin = "engine" | "manual" | "demo";

export interface ExtractedRequirement {
  id: string;
  label: string;
  summary: string;
  category: RequirementCategory;
  /** Exact verbatim substring from the original client message (required for Confirmed/Unclear) */
  clientQuote: string | null;
  /** Whether clientQuote was verified to exist word-for-word in the original message */
  quoteVerified: boolean;
  /** Distinguishes live engine output, manual entries, and static demo data */
  origin?: RequirementOrigin;
  /** Optional explanation of why a phrase was flagged unclear or missing */
  reason?: string;
}

export interface DeliverableItem {
  id: string;
  title: string;
  status: "Confirmed" | "To be confirmed" | "Not requested";
  clientQuote?: string | null;
  included: boolean;
}

export interface ClarificationQuestion {
  id: string;
  question: string;
  priority: PriorityLevel;
  source: "unclear" | "missing" | "user" | "suggested_ai";
  relatedLabel?: string;
}

export interface BriefDraft {
  projectName: string;
  projectType: ProjectType;
  overview: string;
  objectives: string;
  scopeIn: string[];
  scopeOut: string[];
  requirementsNote: string;
  deliverables: DeliverableItem[];
  assumptions: string[];
}

export type EngineConnectionState =
  | "not_connected"
  | "connected"
  | "demonstration";

export interface AnalysisOutput {
  engineState: EngineConnectionState;
  analyzedAt: string;
  projectType: ProjectType;
  requirements: ExtractedRequirement[];
  deliverables: DeliverableItem[];
  suggestedQuestions: ClarificationQuestion[];
  notRequestedItems: string[];
  /** Optional structured brief draft generated alongside analysis */
  briefDraft?: BriefDraft;
  /** Privacy-safe summary payload that an optional AI service is allowed to see */
  privacySafeLabelsPayload: OptionalAISuggestionPayload;
}

/**
 * Privacy contract: Optional AI suggestion service may ONLY receive
 * project type and checklist labels — NEVER the original client message.
 */
export interface OptionalAISuggestionPayload {
  projectType: ProjectType;
  checklistLabels: Array<{
    label: string;
    status: RequirementCategory;
  }>;
}

export interface AnalysisEngineAdapter {
  readonly id: string;
  readonly name: string;
  analyze(
    originalMessage: string,
    projectType?: ProjectType
  ): Promise<AnalysisOutput> | AnalysisOutput;
}

export interface WorkspaceProjectSummary {
  id: string;
  name: string;
  projectType: ProjectType;
  updatedAt: string;
  status: "Active Session" | "Round 1 Demonstration" | "Not Saved";
  isDemonstration: boolean;
  persisted: false;
}
