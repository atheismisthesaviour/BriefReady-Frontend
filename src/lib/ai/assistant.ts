import type { ProjectType } from "../engine/types.ts";
import type { AssistantMode } from "./types.ts";

/**
 * Server-only. Calls the AI service with the privacy-filtered summary and
 * nothing else. This module never receives the client's message, and it
 * deliberately has no logging of prompts, summaries or responses.
 */

const DEFAULT_MODEL = "claude-haiku-5-5";
const MAX_SUGGESTIONS = 6;
const MAX_SUGGESTION_LENGTH = 300;

const SYSTEM_PROMPT = [
  "You are a small optional helper inside a tool that turns client requests into project briefs.",
  "You only see a short checklist summary: a project type plus requirement labels marked Confirmed, Unclear or Missing.",
  "You have not seen the client's message, so never claim to know what the client said and never invent personal details, names, prices or dates.",
  "Everything you write is a suggestion for the user to accept or ignore. Keep each suggestion to one or two plain sentences.",
  'Reply with JSON only, no markdown: {"suggestions": ["...", "..."]}.',
].join(" ");

function modeInstruction(mode: AssistantMode, projectType: ProjectType): string {
  switch (mode) {
    case "questions":
      return `Suggest up to 5 clear, polite questions the user could send to their client to resolve the Unclear and Missing items. Each question should be short and easy to answer.`;
    case "missing":
      return `Point out up to 5 details that are commonly needed for a ${projectType.replace(
        "_",
        " "
      )} project but are not covered by the checklist. Phrase each as a short note the user can check with the client.`;
    case "ideas":
      return projectType === "logo_branding"
        ? "Brainstorm up to 5 simple, distinct logo direction ideas (style, shapes, colour mood) that fit this checklist."
        : "Brainstorm up to 5 simple content examples (for instance section ideas, headline styles or sample copy topics) that fit this checklist.";
  }
}

export function isAssistantConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export class AssistantUpstreamError extends Error {}

export function parseSuggestions(raw: string): string[] {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new AssistantUpstreamError("unparseable");
  }
  const list =
    typeof parsed === "object" && parsed !== null
      ? (parsed as { suggestions?: unknown }).suggestions
      : null;
  if (!Array.isArray(list)) throw new AssistantUpstreamError("bad shape");

  const suggestions = list
    .filter((s): s is string => typeof s === "string")
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .map((s) =>
      s.length > MAX_SUGGESTION_LENGTH
        ? `${s.slice(0, MAX_SUGGESTION_LENGTH - 1).trimEnd()}…`
        : s
    )
    .slice(0, MAX_SUGGESTIONS);

  if (suggestions.length === 0) throw new AssistantUpstreamError("empty");
  return suggestions;
}

export async function requestSuggestions(args: {
  mode: AssistantMode;
  projectType: ProjectType;
  summary: string;
}): Promise<string[]> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new AssistantUpstreamError("not configured");

  let response: Response;
  try {
    response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: process.env.BRIEFREADY_AI_MODEL || DEFAULT_MODEL,
        max_tokens: 700,
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: `${args.summary}\n\nTask: ${modeInstruction(
              args.mode,
              args.projectType
            )}`,
          },
        ],
      }),
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    });
  } catch {
    throw new AssistantUpstreamError("network");
  }

  if (!response.ok) throw new AssistantUpstreamError(`status ${response.status}`);

  const data = (await response.json()) as {
    content?: Array<{ type?: string; text?: string }>;
  };
  const text = (data.content ?? [])
    .filter((block) => block.type === "text" && typeof block.text === "string")
    .map((block) => block.text)
    .join("");
  return parseSuggestions(text);
}
