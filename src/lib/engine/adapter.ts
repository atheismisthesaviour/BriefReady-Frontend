import type {
  AnalysisEngineAdapter,
  AnalysisOutput,
  OptionalAISuggestionPayload,
  ProjectType,
} from "./types";

/**
 * Global slot for the backend team's TypeScript analysis engine.
 * Remains null until the core analysis engine module is integrated.
 */
let registeredEngine: AnalysisEngineAdapter | null = null;

export function registerAnalysisEngine(engine: AnalysisEngineAdapter): void {
  registeredEngine = engine;
}

export function unregisterAnalysisEngine(): void {
  registeredEngine = null;
}

export function isAnalysisEngineConnected(): boolean {
  return registeredEngine !== null;
}

export function getRegisteredEngineName(): string | null {
  return registeredEngine ? registeredEngine.name : null;
}

/**
 * Quote-verification helper: verifies that a cited quote exists verbatim
 * inside the original client message (ignoring minor extra whitespace).
 */
export function verifyQuoteInMessage(
  originalMessage: string,
  quote: string | null | undefined
): boolean {
  if (!originalMessage || !quote) return false;
  const normalizedMessage = originalMessage.replace(/\s+/g, " ").trim().toLowerCase();
  const normalizedQuote = quote.replace(/\s+/g, " ").trim().toLowerCase();
  if (!normalizedQuote) return false;
  return normalizedMessage.includes(normalizedQuote);
}

/**
 * Builds the strict privacy-safe payload for any optional AI suggestion service.
 * Only projectType and checklist labels are included — never the client message.
 */
export function buildPrivacySafePayload(
  projectType: ProjectType,
  requirements: Array<{ label: string; category: "confirmed" | "unclear" | "missing" }>
): OptionalAISuggestionPayload {
  return {
    projectType,
    checklistLabels: requirements.map((item) => ({
      label: item.label,
      status: item.category,
    })),
  };
}

/**
 * Runs analysis through the registered TypeScript engine if connected.
 * When no backend engine is connected yet, honestly returns an empty
 * `not_connected` state without fabricating any analysis results.
 */
export async function runRequestAnalysis(
  originalMessage: string,
  projectType: ProjectType = "website"
): Promise<AnalysisOutput> {
  if (!registeredEngine) {
    return {
      engineState: "not_connected",
      analyzedAt: new Date().toISOString(),
      projectType,
      requirements: [],
      deliverables: [],
      suggestedQuestions: [],
      notRequestedItems: [],
      privacySafeLabelsPayload: {
        projectType,
        checklistLabels: [],
      },
    };
  }

  const output = await registeredEngine.analyze(originalMessage, projectType);
  // Enforce quote verification on every Confirmed point returned by any engine
  const verifiedRequirements = output.requirements.map((req) => {
    const isVerified = verifyQuoteInMessage(originalMessage, req.clientQuote);
    if (req.category === "confirmed" && !isVerified) {
      return {
        ...req,
        category: "unclear" as const,
        quoteVerified: false,
        origin: req.origin ?? ("engine" as const),
        reason:
          "Downgraded from Confirmed because the cited quote was not found verbatim in the original message.",
      };
    }
    return {
      ...req,
      quoteVerified: isVerified,
      origin: req.origin ?? ("engine" as const),
    };
  });

  return {
    ...output,
    engineState:
      output.engineState === "demonstration" ? "demonstration" : "connected",
    requirements: verifiedRequirements,
    privacySafeLabelsPayload: buildPrivacySafePayload(
      output.projectType,
      verifiedRequirements
    ),
  };
}

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  website: "Website",
  web_app: "Web Application",
  logo_branding: "Logo & Branding",
  video_media: "Video & Media",
  general: "General Project",
};
