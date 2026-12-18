import assert from "node:assert/strict";
import test from "node:test";
import {
  runRequestAnalysis,
  unregisterAnalysisEngine,
  verifyQuoteInMessage,
} from "./adapter.ts";
import {
  analyzeLocally,
  deriveProjectTitleFromMessage,
  registerLocalAnalysisEngine,
} from "./local-analysis-engine.ts";
import type { ProjectType } from "./types.ts";

const URBAN_THREADS_MESSAGE =
  "I need a website for my clothing brand called Urban Threads. The website should display our products, prices, brand story and contact information. Customers should be able to browse our collection and contact us through WhatsApp. I want a black and white design with a premium feel. The website should work on mobile phones as well. I need it ready before our launch next month.";

test("REGRESSION: Urban Threads request extracts all 8+ requirements, relative timeline, B&W confirmed, premium feel unclear, and proper title", () => {
  const out = analyzeLocally(URBAN_THREADS_MESSAGE, "website");

  const confirmed = out.requirements.filter((r) => r.category === "confirmed");
  const unclear = out.requirements.filter((r) => r.category === "unclear");
  const missing = out.requirements.filter((r) => r.category === "missing");

  const confirmedLabels = confirmed.map((r) => r.label);

  // All 8 explicit requirements + relative timeline must be confirmed
  for (const expected of [
    "Product showcase",
    "Pricing display",
    "Brand story section",
    "Contact information",
    "Collection browsing",
    "WhatsApp contact",
    "Mobile responsiveness",
    "Black-and-white colour scheme",
    "Target timeline",
  ]) {
    assert.ok(
      confirmedLabels.includes(expected),
      `Expected confirmed requirement missing: ${expected}`
    );
  }

  // Deadline must NOT be marked missing
  assert.equal(
    missing.some((r) => /deadline|timeline/i.test(r.label)),
    false
  );

  // Clarification question asks for exact launch date
  assert.ok(
    out.suggestedQuestions.some((q) => /exact target launch date/i.test(q.question))
  );

  // "premium feel" must be Unclear independently of "black and white design"
  const visualUnclear = unclear.find((r) => r.label === "Visual direction & feel");
  assert.ok(visualUnclear);
  assert.equal(visualUnclear.clientQuote?.toLowerCase(), "premium feel");

  // Every confirmed item has a verbatim quote verified in the original message
  for (const req of confirmed) {
    assert.equal(req.quoteVerified, true);
    assert.ok(req.clientQuote);
    assert.equal(verifyQuoteInMessage(URBAN_THREADS_MESSAGE, req.clientQuote), true);
  }

  // BriefDraft reflects all confirmed items and proper title + capitalization
  assert.equal(out.briefDraft?.projectName, "Urban Threads Website");
  assert.notEqual(out.briefDraft?.projectName.toLowerCase(), "hi");
  assert.ok((out.briefDraft?.scopeIn.length ?? 0) >= 9);
  assert.ok(out.briefDraft?.objectives.includes("WhatsApp"));
  assert.ok(
    out.briefDraft?.objectives.includes("Ready before the client's launch next month.")
  );
});

test("REGRESSION (Test Case B): Task Management Web App extracts all 6 confirmed, file attachments tentative, simple/fast unclear, web_app type, no website questions", () => {
  const msg =
    "I want to build a task management app for small teams. Users should be able to create tasks, assign them to team members, set deadlines and track progress. It should have a dashboard and email notifications. The app should be simple and fast. We might add file attachments later.";

  // The selected project type is explicit and remains authoritative.
  const out = analyzeLocally(msg, "web_app");
  assert.equal(out.projectType, "web_app");
  assert.equal(out.briefDraft?.projectType, "web_app");
  assert.equal(out.briefDraft?.projectName, "Small Team Task Management App");

  const confirmed = out.requirements.filter((r) => r.category === "confirmed");
  const unclear = out.requirements.filter((r) => r.category === "unclear");
  const confirmedLabels = confirmed.map((r) => r.label);

  for (const expected of [
    "Task creation",
    "Task assignment to team members",
    "Deadline management",
    "Progress tracking",
    "Dashboard",
    "Email notifications",
  ]) {
    assert.ok(
      confirmedLabels.includes(expected),
      `Missing confirmed requirement: ${expected}`
    );
  }

  // File attachments must stay unclear / To be confirmed, NEVER confirmed deliverable
  assert.equal(confirmedLabels.includes("File attachments"), false);
  assert.ok(unclear.some((r) => r.label === "File attachments"));
  const fileDeliv = out.deliverables.find((d) =>
    d.title.toLowerCase().includes("file")
  );
  assert.ok(fileDeliv);
  assert.equal(fileDeliv.status, "To be confirmed");

  // "simple" and "fast" must be Unclear
  assert.ok(
    unclear.some((r) => r.clientQuote?.toLowerCase() === "simple")
  );
  assert.ok(
    unclear.some((r) => r.clientQuote?.toLowerCase() === "fast")
  );

  // No website-specific sitemap or photography questions
  const allQuestionText = out.suggestedQuestions
    .map((q) => q.question.toLowerCase())
    .join(" ");
  assert.equal(/sitemap|how many pages|photography|product images/.test(allQuestionText), false);

  // Relevant web-app questions present & no duplicate questions
  assert.ok(/roles and permissions/.test(allQuestionText));
  assert.ok(/email notifications/.test(allQuestionText));
  assert.ok(/task statuses/.test(allQuestionText));

  const uniqueQuestions = new Set(
    out.suggestedQuestions.map((q) => q.question.toLowerCase())
  );
  assert.equal(uniqueQuestions.size, out.suggestedQuestions.length);

  // All 6 confirmed items appear in briefDraft.scopeIn and meaningful overview
  assert.ok((out.briefDraft?.scopeIn.length ?? 0) >= 6);
  assert.ok(
    out.briefDraft?.overview.includes("Small Team Task Management App")
  );
  assert.ok(out.briefDraft?.overview.includes("task creation"));
  assert.ok(out.briefDraft?.overview.includes("email notifications"));
  assert.ok(out.briefDraft?.overview.includes("To be confirmed"));
});

test("REGRESSION: tentative requirement ('might ... later') stays Unclear, never Confirmed", () => {
  const msg = "We might add file attachments later.";
  const out = analyzeLocally(msg, "web_app");
  const confirmed = out.requirements.filter((r) => r.category === "confirmed");
  const unclear = out.requirements.filter((r) => r.category === "unclear");

  assert.equal(
    confirmed.some((r) => r.label === "File attachments"),
    false
  );
  assert.ok(unclear.some((r) => r.label === "File attachments"));
});

test("REGRESSION: explicit exclusion ('don't want online payments') goes to notRequestedItems and scopeOut", () => {
  const msg = "I want a website, but I don't want online payments.";
  const out = analyzeLocally(msg, "website");
  const confirmed = out.requirements.filter((r) => r.category === "confirmed");

  assert.ok(confirmed.some((r) => r.label === "Website build"));
  assert.equal(
    confirmed.some((r) => r.label === "Online payments"),
    false
  );
  assert.ok(out.notRequestedItems.includes("Online payments"));
  assert.ok(out.briefDraft?.scopeOut.includes("Online payments"));
  assert.ok(
    out.deliverables.some(
      (d) => d.title.includes("payment") && d.status === "Not requested"
    )
  );
});

test("REGRESSION: relative timeline ('before our launch next month') is confirmed with exact-date question", () => {
  const msg = "Finish it before our launch next month.";
  const out = analyzeLocally(msg, "website");
  const confirmed = out.requirements.filter((r) => r.category === "confirmed");
  const missing = out.requirements.filter((r) => r.category === "missing");

  const timeline = confirmed.find((r) => r.label === "Target timeline");
  assert.ok(timeline);
  assert.equal(timeline.quoteVerified, true);
  assert.equal(
    missing.some((r) => /deadline|timeline/i.test(r.label)),
    false
  );
  assert.ok(
    out.suggestedQuestions.some((q) => /exact target launch date/i.test(q.question))
  );
});

test("REGRESSION: multiple requirements in a single sentence are all extracted separately", () => {
  const msg =
    "The app should let users create tasks, assign them to teammates, set deadlines and track progress.";
  const out = analyzeLocally(msg, "web_app");
  const confirmedLabels = out.requirements
    .filter((r) => r.category === "confirmed")
    .map((r) => r.label);

  assert.ok(
    confirmedLabels.includes("Task assignment to team members"),
    "Missing Task assignment to team members"
  );
  for (const expected of [
    "Task creation",
    "Deadline management",
    "Progress tracking",
  ]) {
    assert.ok(
      confirmedLabels.includes(expected),
      `Missing extracted requirement: ${expected}`
    );
  }
});

test("REGRESSION: vague language ('modern') does not invalidate concrete requirements in same sentence", () => {
  const msg =
    "Build a modern website with product pages, pricing and WhatsApp contact.";
  const out = analyzeLocally(msg, "website");
  const confirmedLabels = out.requirements
    .filter((r) => r.category === "confirmed")
    .map((r) => r.label);
  const unclear = out.requirements.filter((r) => r.category === "unclear");

  assert.ok(confirmedLabels.includes("Product showcase"));
  assert.ok(confirmedLabels.includes("Pricing display"));
  assert.ok(confirmedLabels.includes("WhatsApp contact"));
  assert.ok(
    unclear.some((r) => r.clientQuote?.toLowerCase() === "modern")
  );
});

test("REGRESSION: deriveProjectTitleFromMessage ignores greetings and builds brand title", () => {
  const title = deriveProjectTitleFromMessage(
    "hi, " + URBAN_THREADS_MESSAGE,
    "website"
  );
  assert.equal(title, "Urban Threads Website");
});

test("exact quote verification & confirmed vs unclear vs refusal classification", () => {
  const msg =
    "I don't want a blog, a shop or a login, but I need a form and my contact details. Maybe a gallery later. Make it modern, attractive, easy to use, and do it quickly.";
  const out = analyzeLocally(msg, "website");

  assert.equal(out.engineState, "demonstration");

  const confirmed = out.requirements.filter((r) => r.category === "confirmed");
  const unclear = out.requirements.filter((r) => r.category === "unclear");
  const missing = out.requirements.filter((r) => r.category === "missing");

  assert.ok(confirmed.length >= 2);
  for (const req of confirmed) {
    assert.equal(req.quoteVerified, true);
    assert.ok(req.clientQuote);
    assert.equal(verifyQuoteInMessage(msg, req.clientQuote), true);
  }

  assert.ok(unclear.some((r) => r.label.toLowerCase().includes("gallery")));
  assert.ok(unclear.some((r) => r.label === "Visual direction & feel"));
  assert.ok(unclear.some((r) => r.label === "Performance / speed expectation"));
  assert.ok(unclear.some((r) => r.label === "Usability expectation"));

  assert.ok(out.notRequestedItems.includes("Blog / articles section"));
  assert.ok(out.notRequestedItems.includes("Online payments"));
  assert.ok(out.notRequestedItems.includes("User login / authentication"));

  assert.ok(missing.length >= 1);
  for (const req of missing) {
    assert.equal(req.clientQuote, null);
    assert.equal(req.quoteVerified, false);
  }
});

test("respects an explicit Website selection even when the message mentions an app", () => {
  const out = analyzeLocally(
    "I want to build a task management app for small teams.",
    "website"
  );
  assert.equal(out.projectType, "website");
  assert.equal(out.briefDraft?.projectType, "website");
});

test("supports all five project types with project-specific checklists and BriefDraft", () => {
  const types: ProjectType[] = [
    "website",
    "web_app",
    "logo_branding",
    "video_media",
    "general",
  ];

  for (const type of types) {
    const out = analyzeLocally("Need a professional solution soon.", type);
    assert.equal(out.projectType, type);
    assert.ok(out.requirements.length > 0);
    assert.ok(out.suggestedQuestions.length > 0);
    assert.ok(out.briefDraft);
    assert.equal(out.briefDraft?.projectType, type);
    assert.ok(out.briefDraft?.assumptions.length >= 1);
  }
});

test("handles empty and very short messages safely without fabricating quotes", () => {
  const emptyOut = analyzeLocally("   ", "website");
  assert.equal(emptyOut.requirements.length, 0);
  assert.equal(emptyOut.deliverables.length, 0);

  const shortOut = analyzeLocally("Need help", "general");
  assert.ok(shortOut.requirements.length >= 1);
  assert.equal(
    shortOut.requirements.filter((r) => r.category === "confirmed").length,
    0
  );
  for (const req of shortOut.requirements) {
    if (req.clientQuote) {
      assert.equal(verifyQuoteInMessage("Need help", req.clientQuote), true);
    }
  }
});

test("handles long messages cleanly", () => {
  const longMsg =
    "Build a website with a contact form and my contact details. ".repeat(60) +
    "Make it modern and user-friendly.";
  const out = analyzeLocally(longMsg, "website");
  assert.ok(out.requirements.length > 0);
  assert.ok(out.briefDraft);
  for (const req of out.requirements) {
    if (req.category === "confirmed") {
      assert.equal(verifyQuoteInMessage(longMsg, req.clientQuote), true);
    }
  }
});

test("end-to-end adapter integration works with zero network calls", async () => {
  const originalFetch = globalThis.fetch;
  let fetchCalled = false;
  globalThis.fetch = (async () => {
    fetchCalled = true;
    throw new Error("Network should not be called");
  }) as typeof fetch;

  registerLocalAnalysisEngine();
  try {
    const out = await runRequestAnalysis(
      "Build a website with a form. I will send the logo.",
      "website"
    );
    assert.equal(fetchCalled, false);
    assert.equal(out.engineState, "demonstration");
    assert.ok(
      out.requirements.some(
        (r) => r.category === "confirmed" && r.quoteVerified === true
      )
    );
    assert.ok(out.briefDraft);
  } finally {
    unregisterAnalysisEngine();
    globalThis.fetch = originalFetch;
  }
});
