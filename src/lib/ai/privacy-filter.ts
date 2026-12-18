import { KNOWN_CHECKLIST_LABELS } from "../engine/local-analysis-engine.ts";
import { PROJECT_TYPES, type ProjectType } from "../engine/types.ts";
import {
  ASSISTANT_MODES,
  type AssistantErrorCode,
  type AssistantMode,
} from "./types.ts";

/**
 * Server-side privacy filter for the optional AI assistant.
 *
 * Design: privacy comes from WHAT is allowed through, not from asking the model
 * to ignore things. The summary is assembled only from
 *   - the selected project type (fixed enum), and
 *   - checklist labels that exist in the engine's fixed vocabulary.
 * Any other text (client message, quotes, contact details, free-typed labels)
 * has no path into the summary. Nothing here logs or stores input.
 */

const ALLOWED_TOP_LEVEL_KEYS = new Set(["mode", "projectType", "items"]);
const ALLOWED_ITEM_KEYS = new Set(["label", "status"]);
const STATUSES = new Set(["confirmed", "unclear", "missing"]);
const MAX_ITEMS = 40;
const MAX_LABEL_LENGTH = 80;

const SAFE_LABELS_BY_LOWERCASE = new Map(
  KNOWN_CHECKLIST_LABELS.map((label) => [label.toLowerCase(), label])
);

/** Patterns that suggest personal / identifying data inside a custom label. */
const PERSONAL_DATA_PATTERNS: RegExp[] = [
  /[^\s@]+@[^\s@]+/, // email-like
  /@\w{2,}/, // social handle
  /\b(?:https?:\/\/|www\.)\S+/i, // URL
  /\b[a-z0-9-]+\.(?:com|in|org|net|io|co|app|dev|me|info|biz|ai)\b/i, // bare domain
  /(?:\d[\s().-]?){7,}/, // phone / long number runs
  /\b\d{1,3}(?:\.\d{1,3}){3}\b/, // IPv4
  /\b(?:whatsapp|telegram|insta(?:gram)?|call me|phone|mobile|contact me)\b[^a-z]*\+?\d/i,
];

export function looksLikePersonalData(text: string): boolean {
  return PERSONAL_DATA_PATTERNS.some((pattern) => pattern.test(text));
}

export type FilterResult =
  | {
      ok: true;
      mode: AssistantMode;
      projectType: ProjectType;
      /** Plain-text summary containing only fixed-vocabulary labels. */
      summary: string;
      labelCount: number;
      omittedCustomCount: number;
    }
  | { ok: false; code: AssistantErrorCode; message: string };

const fail = (code: AssistantErrorCode, message: string): FilterResult => ({
  ok: false,
  code,
  message,
});

const PROJECT_TYPE_NAMES: Record<ProjectType, string> = {
  website: "Website",
  web_app: "Web application",
  logo_branding: "Logo and branding",
  video_media: "Video and media",
  general: "General project",
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function buildPrivacyFilteredSummary(input: unknown): FilterResult {
  const invalid = fail(
    "invalid_request",
    "The assistant request was not in the expected format."
  );

  if (!isPlainObject(input)) return invalid;

  // Reject unknown fields outright (e.g. `message`, `originalMessage`, `clientQuote`)
  // so a client bug can never smuggle raw text into the pipeline.
  for (const key of Object.keys(input)) {
    if (!ALLOWED_TOP_LEVEL_KEYS.has(key)) return invalid;
  }

  const { mode, projectType, items } = input;
  if (
    typeof mode !== "string" ||
    !(ASSISTANT_MODES as readonly string[]).includes(mode)
  ) {
    return invalid;
  }
  if (
    typeof projectType !== "string" ||
    !(PROJECT_TYPES as readonly string[]).includes(projectType)
  ) {
    return invalid;
  }
  if (!Array.isArray(items) || items.length > MAX_ITEMS) return invalid;

  const buckets: Record<"confirmed" | "unclear" | "missing", string[]> = {
    confirmed: [],
    unclear: [],
    missing: [],
  };
  const seen = new Set<string>();
  let omittedCustomCount = 0;
  let personalDataFound = false;

  for (const item of items) {
    if (!isPlainObject(item)) return invalid;
    for (const key of Object.keys(item)) {
      if (!ALLOWED_ITEM_KEYS.has(key)) return invalid;
    }
    const { label, status } = item;
    if (typeof label !== "string" || typeof status !== "string") return invalid;
    if (!STATUSES.has(status)) return invalid;
    if (label.length > MAX_LABEL_LENGTH * 4) return invalid;

    const normalized = label.replace(/\s+/g, " ").trim();
    if (!normalized) continue;

    const safeLabel = SAFE_LABELS_BY_LOWERCASE.get(normalized.toLowerCase());
    if (safeLabel) {
      const dedupeKey = `${status}:${safeLabel}`;
      if (!seen.has(dedupeKey)) {
        seen.add(dedupeKey);
        buckets[status as keyof typeof buckets].push(safeLabel);
      }
      continue;
    }

    // Custom (free-typed) label: never forwarded. If it also looks like it
    // contains personal data, stop the whole request.
    if (looksLikePersonalData(normalized)) personalDataFound = true;
    omittedCustomCount += 1;
  }

  if (personalDataFound) {
    return fail(
      "personal_data",
      "Some items look like they contain personal details (for example an email, phone number or link), so nothing was sent to the AI. Remove those details and try again."
    );
  }

  const labelCount =
    buckets.confirmed.length + buckets.unclear.length + buckets.missing.length;

  if (labelCount === 0) {
    return fail(
      "nothing_to_share",
      "There isn't enough structured project information to summarise without using your own wording, so nothing was sent to the AI. Run the analysis first, or remove personal details from custom items and try again."
    );
  }

  const lines = [`Project type: ${PROJECT_TYPE_NAMES[projectType as ProjectType]}`];
  if (buckets.confirmed.length) lines.push(`Confirmed: ${buckets.confirmed.join("; ")}`);
  if (buckets.unclear.length) lines.push(`Unclear: ${buckets.unclear.join("; ")}`);
  if (buckets.missing.length) lines.push(`Missing: ${buckets.missing.join("; ")}`);

  return {
    ok: true,
    mode: mode as AssistantMode,
    projectType: projectType as ProjectType,
    summary: lines.join("\n"),
    labelCount,
    omittedCustomCount,
  };
}
