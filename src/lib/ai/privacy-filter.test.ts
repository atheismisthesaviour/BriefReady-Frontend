import assert from "node:assert/strict";
import test from "node:test";
import { buildPrivacyFilteredSummary } from "./privacy-filter.ts";
import { parseSuggestions, requestSuggestions } from "./assistant.ts";
import { analyzeLocally } from "../engine/local-analysis-engine.ts";

const base = { mode: "questions", projectType: "website" } as const;

test("summary contains only the project type and fixed checklist labels", () => {
  const result = buildPrivacyFilteredSummary({
    ...base,
    items: [
      { label: "Contact form", status: "confirmed" },
      { label: "budget range", status: "missing" },
      { label: "Contact form", status: "confirmed" },
    ],
  });
  assert.ok(result.ok);
  assert.equal(
    result.summary,
    "Project type: Website\nConfirmed: Contact form\nMissing: Budget range"
  );
  assert.equal(result.labelCount, 2);
});

test("unknown fields such as the raw message are rejected, not forwarded", () => {
  for (const extra of ["message", "originalMessage", "clientQuote", "contact"]) {
    const result = buildPrivacyFilteredSummary({
      ...base,
      items: [{ label: "Contact form", status: "confirmed" }],
      [extra]: "Hi, I'm Priya, call me on +91 98765 43210",
    });
    assert.equal(result.ok, false, `${extra} must be rejected`);
  }
  const itemLevel = buildPrivacyFilteredSummary({
    ...base,
    items: [
      { label: "Contact form", status: "confirmed", clientQuote: "my number is 9876543210" },
    ],
  });
  assert.equal(itemLevel.ok, false);
});

test("custom labels are never forwarded; personal data blocks the whole request", () => {
  const custom = buildPrivacyFilteredSummary({
    ...base,
    items: [
      { label: "Contact form", status: "confirmed" },
      { label: "Rahul's custom thing", status: "unclear" },
    ],
  });
  assert.ok(custom.ok);
  assert.equal(custom.omittedCustomCount, 1);
  assert.ok(!custom.summary.includes("Rahul"));

  for (const label of [
    "email priya@example.com",
    "call 98765 43210",
    "see https://my-shop.example/about",
    "ping @priya_designs",
    "myshop.com redesign",
  ]) {
    const blocked = buildPrivacyFilteredSummary({
      ...base,
      items: [
        { label: "Contact form", status: "confirmed" },
        { label, status: "confirmed" },
      ],
    });
    assert.equal(blocked.ok, false, label);
    assert.ok(!blocked.ok && blocked.code === "personal_data", label);
  }
});

test("nothing safe to summarise means nothing is sent", () => {
  const result = buildPrivacyFilteredSummary({
    ...base,
    items: [{ label: "Some custom item", status: "missing" }],
  });
  assert.ok(!result.ok && result.code === "nothing_to_share");
  assert.equal(buildPrivacyFilteredSummary({ ...base, items: [] }).ok, false);
});

test("invalid modes, project types and statuses are rejected", () => {
  assert.equal(
    buildPrivacyFilteredSummary({ mode: "chat", projectType: "website", items: [] }).ok,
    false
  );
  assert.equal(
    buildPrivacyFilteredSummary({ mode: "ideas", projectType: "x", items: [] }).ok,
    false
  );
  assert.equal(
    buildPrivacyFilteredSummary({
      ...base,
      items: [{ label: "Contact form", status: "done" }],
    }).ok,
    false
  );
});

test("end to end: the outgoing AI request never contains the client's message or contact details", async () => {
  const clientMessage =
    "Hi, I'm Priya Sharma from Sharma Sweets. I need a website with a contact form and prices. " +
    "Email me at priya.sharma@sharmasweets.in or call +91 98765 43210. Make it modern, ASAP.";
  const analysis = analyzeLocally(clientMessage, "website");
  const filtered = buildPrivacyFilteredSummary({
    mode: "questions",
    projectType: "website",
    items: analysis.requirements.map((r) => ({ label: r.label, status: r.category })),
  });
  assert.ok(filtered.ok);

  const originalFetch = globalThis.fetch;
  const originalKey = process.env.ANTHROPIC_API_KEY;
  process.env.ANTHROPIC_API_KEY = "test-key";
  let sentBody = "";
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    sentBody = String(init?.body ?? "");
    return new Response(
      JSON.stringify({
        content: [{ type: "text", text: '{"suggestions":["What is your budget?"]}' }],
      }),
      { status: 200 }
    );
  }) as typeof fetch;

  try {
    const suggestions = await requestSuggestions({
      mode: filtered.mode,
      projectType: filtered.projectType,
      summary: filtered.summary,
    });
    assert.deepEqual(suggestions, ["What is your budget?"]);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.ANTHROPIC_API_KEY;
    else process.env.ANTHROPIC_API_KEY = originalKey;
  }

  for (const secret of ["Priya", "Sharma", "sharmasweets", "98765", "@", "I need a website"]) {
    assert.ok(!sentBody.includes(secret), `outgoing request leaked: ${secret}`);
  }
  assert.ok(sentBody.includes("Project type: Website"));
});

test("parseSuggestions handles fenced JSON, trims and caps, and rejects junk", () => {
  assert.deepEqual(
    parseSuggestions('```json\n{"suggestions":["  A  ", 3, "", "B"]}\n```'),
    ["A", "B"]
  );
  assert.equal(
    parseSuggestions(
      JSON.stringify({ suggestions: Array.from({ length: 12 }, (_, i) => `q${i}`) })
    ).length,
    6
  );
  assert.throws(() => parseSuggestions("not json"));
  assert.throws(() => parseSuggestions('{"suggestions":[]}'));
});
