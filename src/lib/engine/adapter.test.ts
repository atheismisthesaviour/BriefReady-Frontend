import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPrivacySafePayload,
  registerAnalysisEngine,
  runRequestAnalysis,
  unregisterAnalysisEngine,
  verifyQuoteInMessage,
} from "./adapter.ts";

test("verifyQuoteInMessage validates exact phrases case-insensitively", () => {
  const msg = "Build a website. It should have a form and my contact details.";
  assert.equal(verifyQuoteInMessage(msg, "a form"), true);
  assert.equal(verifyQuoteInMessage(msg, "MY CONTACT DETAILS"), true);
  assert.equal(verifyQuoteInMessage(msg, "e-commerce checkout"), false);
  assert.equal(verifyQuoteInMessage(msg, ""), false);
});

test("buildPrivacySafePayload excludes original message and keeps only projectType and checklistLabels", () => {
  const payload = buildPrivacySafePayload("website", [
    { label: "Contact form", category: "confirmed" },
    { label: "Deadline", category: "missing" },
  ]);

  assert.deepEqual(Object.keys(payload).sort(), [
    "checklistLabels",
    "projectType",
  ]);
  assert.equal(payload.projectType, "website");
  assert.equal(payload.checklistLabels.length, 2);
});

test("runRequestAnalysis returns not_connected with zero fake results when no engine is registered", async () => {
  unregisterAnalysisEngine();
  const result = await runRequestAnalysis(
    "Build a modern website quickly.",
    "website"
  );
  assert.equal(result.engineState, "not_connected");
  assert.equal(result.requirements.length, 0);
  assert.equal(result.deliverables.length, 0);
  assert.equal(result.suggestedQuestions.length, 0);
});

test("runRequestAnalysis downgrades Confirmed items when cited quote does not exist verbatim", async () => {
  registerAnalysisEngine({
    id: "mock-test-engine",
    name: "Test Engine",
    analyze(originalMessage, projectType = "website") {
      return {
        engineState: "connected",
        analyzedAt: "now",
        projectType,
        requirements: [
          {
            id: "1",
            label: "Contact form",
            summary: "Requested form",
            category: "confirmed",
            clientQuote: "a form",
            quoteVerified: true,
          },
          {
            id: "2",
            label: "Invented blog",
            summary: "Hallucinated item",
            category: "confirmed",
            clientQuote: "blog section",
            quoteVerified: false,
          },
        ],
        deliverables: [],
        suggestedQuestions: [],
        notRequestedItems: [],
        privacySafeLabelsPayload: { projectType, checklistLabels: [] },
      };
    },
  });

  try {
    const output = await runRequestAnalysis(
      "Build a website with a form.",
      "website"
    );
    assert.equal(output.engineState, "connected");
    assert.equal(output.requirements[0].category, "confirmed");
    assert.equal(output.requirements[0].quoteVerified, true);
    assert.equal(output.requirements[1].category, "unclear");
    assert.equal(output.requirements[1].quoteVerified, false);
  } finally {
    unregisterAnalysisEngine();
  }
});
