import { buildPrivacySafePayload, verifyQuoteInMessage } from "./engine/adapter";
import type {
  AnalysisOutput,
  BriefDraft,
  ClarificationQuestion,
  ExtractedRequirement,
} from "./engine/types";

/**
 * Exact worked example from Team DeCoders Round 1 specification PDF (Slide 10).
 * Strictly labeled as static demonstration data — never presented as live analysis.
 */
export const ROUND_1_SAMPLE_MESSAGE =
  "Build a website. It should have a form and my contact details. I will send the logo. Do it quickly, and make it modern.";

export const ROUND_1_PROJECT_NAME = "Client Website Request (Round 1 Demo)";

const rawRequirements: Array<Omit<ExtractedRequirement, "quoteVerified">> = [
  {
    id: "demo-req-1",
    label: "Website with a form",
    summary: "Client explicitly requested a website with an interactive form.",
    category: "confirmed",
    clientQuote: "a form",
  },
  {
    id: "demo-req-2",
    label: "Contact details shown",
    summary: "Client confirmed their contact details must appear on the site.",
    category: "confirmed",
    clientQuote: "my contact details",
  },
  {
    id: "demo-req-3",
    label: "Client sends the logo",
    summary: "Client will supply the brand logo asset.",
    category: "confirmed",
    clientQuote: "I will send the logo",
  },
  {
    id: "demo-req-4",
    label: "Speed / timeline expectation",
    summary: "Requested quickly without a target date or review milestone.",
    category: "unclear",
    clientQuote: "quickly",
    reason: 'Vague urgency term ("quickly") does not specify a calendar deadline.',
  },
  {
    id: "demo-req-5",
    label: "Visual style",
    summary: "Requested modern styling without references or brand guidelines.",
    category: "unclear",
    clientQuote: "modern",
    reason: 'Subjective adjective ("modern") needs reference sites or style direction.',
  },
  {
    id: "demo-req-6",
    label: "Pages, content, form fields & deadline",
    summary:
      "Number of pages, copy ownership, specific form fields, and exact deadline were not mentioned.",
    category: "missing",
    clientQuote: null,
    reason: "Important checklist items absent from the original message.",
  },
];

export const ROUND_1_DEMO_ANALYSIS: AnalysisOutput = {
  engineState: "demonstration",
  analyzedAt: "Round 1 Static Reference",
  projectType: "website",
  requirements: rawRequirements.map((r) => ({
    ...r,
    quoteVerified: verifyQuoteInMessage(ROUND_1_SAMPLE_MESSAGE, r.clientQuote),
    origin: "demo" as const,
  })),
  deliverables: [
    {
      id: "demo-del-1",
      title: "Website build with embedded contact form",
      status: "Confirmed",
      clientQuote: "a form",
      included: true,
    },
    {
      id: "demo-del-2",
      title: "Contact details section / display",
      status: "Confirmed",
      clientQuote: "my contact details",
      included: true,
    },
    {
      id: "demo-del-3",
      title: "Logo placement (supplied by client)",
      status: "Confirmed",
      clientQuote: "I will send the logo",
      included: true,
    },
    {
      id: "demo-del-4",
      title: "Total page count & sitemap",
      status: "To be confirmed",
      included: true,
    },
    {
      id: "demo-del-5",
      title: "Page copy & form field specification",
      status: "To be confirmed",
      included: true,
    },
    {
      id: "demo-del-6",
      title: "Confirmed delivery date & review milestones",
      status: "To be confirmed",
      included: true,
    },
  ],
  suggestedQuestions: [],
  notRequestedItems: [],
  privacySafeLabelsPayload: buildPrivacySafePayload("website", rawRequirements),
};

export const ROUND_1_DEMO_BRIEF: BriefDraft = {
  projectName: ROUND_1_PROJECT_NAME,
  projectType: "website",
  overview:
    "Website build including a form and client contact details. Client will provide the logo. Visual style ('modern') and timeline ('quickly') require clarification before work starts.",
  objectives:
    "Launch a clear website featuring the client's contact details and a working form once scope gaps (pages, content, form fields, style, and deadline) are confirmed.",
  scopeIn: [
    "Website build (exact page count to be confirmed)",
    "Contact form (fields to be confirmed)",
    "Display of client contact details",
    "Integration of client-supplied logo",
  ],
  scopeOut: [
    "Copywriting and extra features not mentioned until confirmed by client",
  ],
  requirementsNote:
    "All confirmed items trace directly to the client's original wording. Unsettled items remain marked To be confirmed.",
  deliverables: ROUND_1_DEMO_ANALYSIS.deliverables,
  assumptions: [
    "Pages: To be confirmed",
    "Content ownership: To be confirmed",
    "Form fields: To be confirmed",
    "Visual style ('modern'): To be confirmed",
    "Target deadline ('quickly'): To be confirmed",
  ],
};

export const ROUND_1_DEMO_QUESTIONS: ClarificationQuestion[] = [
  {
    id: "demo-q-1",
    question: "What content goes on the site and in the form?",
    priority: "High",
    source: "missing",
    relatedLabel: "Content & form fields",
  },
  {
    id: "demo-q-2",
    question: "How many pages do you need?",
    priority: "High",
    source: "missing",
    relatedLabel: "Page count",
  },
  {
    id: "demo-q-3",
    question: "What is your deadline?",
    priority: "Medium",
    source: "unclear",
    relatedLabel: "Speed",
  },
  {
    id: "demo-q-4",
    question: "What style do you want? Share an example site or two.",
    priority: "Low",
    source: "unclear",
    relatedLabel: "Style",
  },
];
