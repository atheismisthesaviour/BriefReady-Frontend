import { NextResponse } from "next/server";
import { PROJECT_TYPES, type ProjectType, type RequirementCategory } from "@/lib/engine/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Exact allowlists: arbitrary text, custom labels, quotes, and identifiers are discarded.
const SAFE_LABELS: Record<ProjectType, Set<string>> = {
  website: new Set([
    "Website build",
    "Product showcase",
    "Pricing display",
    "Brand story section",
    "Collection browsing",
    "WhatsApp contact",
    "Contact form",
    "Contact information",
    "Black-and-white colour scheme",
    "Mobile responsiveness",
    "Client supplies logo",
    "Online payments",
    "Blog / articles section",
    "User login / authentication",
    "Image gallery / portfolio",
    "Booking / scheduling",
    "Page structure & sitemap",
    "Content ownership",
    "Product images & photography",
    "Contact details",
    "Hosting & domain",
    "Timeline",
    "Accessibility",
    "Integrations",
    "Maintenance",
  ]),
  web_app: new Set([
    "Web application",
    "User login / authentication",
    "Task creation",
    "Task assignment to team members",
    "Deadline management",
    "Progress tracking",
    "Dashboard",
    "Email notifications",
    "File attachments",
    "User roles",
    "Core workflows",
    "Data storage",
    "Security",
    "Performance",
    "Integrations",
    "Launch criteria",
  ]),
  logo_branding: new Set([
    "Logo design",
    "Brand name",
    "Target audience",
    "Brand personality",
    "Logo variations",
    "Color palette",
    "Typography",
    "Usage guidelines",
    "Deliverable formats",
    "Client supplies logo",
  ]),
  video_media: new Set([
    "Video editing / production",
    "Video objective",
    "Target platform",
    "Duration",
    "Aspect ratio",
    "Script & storyboard",
    "Footage & assets",
    "Editing style",
    "Captions",
    "Music licensing",
    "Export formats",
  ]),
  general: new Set([
    "Project goal",
    "Target audience",
    "Scope",
    "Deliverables",
    "Timeline",
    "Budget",
    "Constraints",
    "Success criteria",
    "Integrations",
    "Accessibility",
    "Maintenance",
  ]),
};

const VALID_STATUSES = new Set<RequirementCategory>([
  "confirmed",
  "unclear",
  "missing",
]);

// Best-effort per-instance throttling to reduce accidental public API spend.
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 6;
const requestCounts = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(request: Request): boolean {
  const forwarded = request.headers.get("x-forwarded-for");
  const clientKey = (forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown").slice(0, 80);
  const now = Date.now();
  const current = requestCounts.get(clientKey);

  if (!current || current.resetAt <= now) {
    requestCounts.set(clientKey, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }

  current.count += 1;
  if (requestCounts.size > 1_000) {
    for (const [key, entry] of requestCounts) {
      if (entry.resetAt <= now) requestCounts.delete(key);
    }
  }
  return current.count > RATE_LIMIT_MAX_REQUESTS;
}

function cleanList(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && item.length <= 240)
    .slice(0, limit);
}

export async function POST(request: Request) {
  if (isRateLimited(request)) {
    return NextResponse.json(
      { error: "Too many assistant requests. Please wait a minute and try again." },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }

  let body: Record<string, unknown>;

  try {
    const rawBody = await request.text();
    if (rawBody.length > 8_000) {
      return NextResponse.json({ error: "The safe summary is too large." }, { status: 413 });
    }
    body = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  // Reject unexpected keys instead of silently accepting raw messages or personal data.
  if (Object.keys(body).some((key) => key !== "projectType" && key !== "checklistLabels")) {
    return NextResponse.json(
      { error: "Only project type and structured checklist labels are accepted." },
      { status: 400 }
    );
  }

  const projectType = body.projectType;
  if (typeof projectType !== "string" || !PROJECT_TYPES.includes(projectType as ProjectType)) {
    return NextResponse.json({ error: "Choose a supported project type." }, { status: 400 });
  }

  const rawItems = Array.isArray(body.checklistLabels) ? body.checklistLabels : [];
  const allowlist = SAFE_LABELS[projectType as ProjectType];
  const safeItems = rawItems.slice(0, 40).flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const candidate = item as Record<string, unknown>;
    if (
      typeof candidate.label !== "string" ||
      !allowlist.has(candidate.label) ||
      typeof candidate.status !== "string" ||
      !VALID_STATUSES.has(candidate.status as RequirementCategory)
    ) {
      return [];
    }
    return [{ label: candidate.label, status: candidate.status }];
  });

  if (safeItems.length === 0) {
    return NextResponse.json(
      {
        error:
          "No safe project details could be prepared. Review the structured requirements and remove any personal or identifying details before trying again.",
      },
      { status: 422 }
    );
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "The assistant is not configured yet. Add OPENAI_API_KEY to the server environment." },
      { status: 503 }
    );
  }

  // This is the only project context sent to the AI provider. It is built from
  // fixed allowlisted labels and enum statuses, never from user-entered text.
  const privacyFilteredSummary = safeItems
    .map((item) => "- " + item.label + ": " + item.status)
    .join("\n");

  try {
    const aiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + apiKey,
        "Content-Type": "application/json",
      },
      cache: "no-store",
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        temperature: 0.4,
        max_completion_tokens: 900,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You are BriefReady's optional project-discovery assistant. The only context you may use is the project type and privacy-filtered checklist summary. Return JSON with three arrays: questions (up to 4 clear clarification questions), missingDetails (up to 4 concise checklist areas worth checking), and ideas (up to 3 generic creative starting points). For logo_branding, ideas may be logo directions; for website or web_app, ideas may be content examples; for video_media, ideas may be simple creative concepts. Treat every output as a suggestion, never as a fact. Do not invent personal details, names, contact information, exact budgets, or deadlines. Keep suggestions practical and concise.",
          },
          {
            role: "user",
            content: JSON.stringify({
              projectType,
              privacyFilteredSummary,
            }),
          },
        ],
      }),
    });

    if (!aiResponse.ok) {
      return NextResponse.json(
        { error: "The assistant service is temporarily unavailable. Please try again later." },
        { status: 502 }
      );
    }

    const providerPayload = await aiResponse.json();
    const content = providerPayload?.choices?.[0]?.message?.content;
    if (typeof content !== "string") {
      return NextResponse.json({ error: "The assistant returned an unreadable response." }, { status: 502 });
    }

    const parsed = JSON.parse(content) as Record<string, unknown>;
    return NextResponse.json({
      questions: cleanList(parsed.questions, 4),
      missingDetails: cleanList(parsed.missingDetails, 4),
      ideas: cleanList(parsed.ideas, 3),
    });
  } catch {
    // Do not log request bodies, filtered summaries, or provider payloads.
    return NextResponse.json(
      { error: "Could not generate suggestions. Please try again." },
      { status: 502 }
    );
  }
}
