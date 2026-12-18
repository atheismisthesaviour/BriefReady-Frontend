import type { ProjectType, RequirementCategory } from "../engine/types.ts";

export const ASSISTANT_MODES = ["questions", "missing", "ideas"] as const;
export type AssistantMode = (typeof ASSISTANT_MODES)[number];

/** The ONLY shape the browser may send to /api/assistant. No free text, ever. */
export interface AssistantRequest {
  mode: AssistantMode;
  projectType: ProjectType;
  items: Array<{ label: string; status: RequirementCategory }>;
}

export interface AssistantSuccess {
  suggestions: string[];
  shared: {
    projectType: ProjectType;
    labelCount: number;
    omittedCustomCount: number;
  };
}

export type AssistantErrorCode =
  | "invalid_request"
  | "personal_data"
  | "nothing_to_share"
  | "not_configured"
  | "rate_limited"
  | "unavailable";

export interface AssistantFailure {
  error: AssistantErrorCode;
  message: string;
}
