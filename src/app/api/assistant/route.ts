import { NextResponse, type NextRequest } from "next/server";
import { isAssistantConfigured, requestSuggestions } from "@/lib/ai/assistant";
import { buildPrivacyFilteredSummary } from "@/lib/ai/privacy-filter";
import type {
  AssistantErrorCode,
  AssistantFailure,
  AssistantSuccess,
} from "@/lib/ai/types";

// NOTE: This route intentionally never logs request bodies, summaries or AI output.

const MAX_BODY_BYTES = 8 * 1024;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 15;
const hits = new Map<string, number[]>();

/** Best-effort, in-memory limiter (per server instance). Keys are never logged. */
function isRateLimited(request: NextRequest): boolean {
  const key =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    for (const [k, times] of hits) {
      if (times.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
    }
  }
  return recent.length > MAX_REQUESTS_PER_WINDOW;
}

function failure(
  error: AssistantErrorCode,
  message: string,
  status: number
): NextResponse<AssistantFailure> {
  return NextResponse.json({ error, message }, { status });
}

export async function GET(request: NextRequest) {
  void request;
  return NextResponse.json({ enabled: isAssistantConfigured() });
}

export async function POST(request: NextRequest) {
  if (!isAssistantConfigured()) {
    return failure(
      "not_configured",
      "The AI assistant isn't set up on this deployment. Everything else in BriefReady works without it.",
      503
    );
  }
  if (isRateLimited(request)) {
    return failure(
      "rate_limited",
      "Too many assistant requests. Please wait a few minutes and try again.",
      429
    );
  }

  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return failure("invalid_request", "The assistant request was too large.", 413);
  }

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return failure("invalid_request", "The assistant request was not valid.", 400);
  }

  const filtered = buildPrivacyFilteredSummary(body);
  if (!filtered.ok) {
    return failure(filtered.code, filtered.message, 422);
  }

  try {
    const suggestions = await requestSuggestions({
      mode: filtered.mode,
      projectType: filtered.projectType,
      summary: filtered.summary,
    });
    const payload: AssistantSuccess = {
      suggestions,
      shared: {
        projectType: filtered.projectType,
        labelCount: filtered.labelCount,
        omittedCustomCount: filtered.omittedCustomCount,
      },
    };
    return NextResponse.json(payload);
  } catch {
    // Respond generically; request content and AI output are never logged.
    return failure(
      "unavailable",
      "The AI assistant couldn't respond right now. You can continue without it.",
      502
    );
  }
}
