import { jsPDF } from "jspdf";
import { PROJECT_TYPE_LABELS } from "@/lib/engine/adapter";
import type {
  BriefDraft,
  ClarificationQuestion,
  ExtractedRequirement,
  PriorityLevel,
} from "@/lib/engine/types";

export function formatBriefAsPlainText(params: {
  brief: BriefDraft;
  requirements: ExtractedRequirement[];
  questions: ClarificationQuestion[];
  originalMessage: string;
  isDemonstration: boolean;
}): string {
  const { brief, requirements, questions, originalMessage, isDemonstration } =
    params;

  const confirmed = requirements.filter((r) => r.category === "confirmed");
  const unclear = requirements.filter((r) => r.category === "unclear");
  const missing = requirements.filter((r) => r.category === "missing");
  const activeDeliverables = brief.deliverables.filter((d) => d.included);

  const priorityOrder: PriorityLevel[] = ["High", "Medium", "Low"];
  const sortedQuestions = [...questions].sort(
    (a, b) =>
      priorityOrder.indexOf(a.priority) - priorityOrder.indexOf(b.priority)
  );

  const lines: string[] = [
    `PROJECT BRIEF: ${brief.projectName || "Untitled Client Brief"}`,
    `Project Type: ${PROJECT_TYPE_LABELS[brief.projectType]}`,
    ...(isDemonstration
      ? ["Note: Generated from Team DeCoders Round 1 Static Demonstration Data."]
      : []),
    "",
    "1. OVERVIEW",
    brief.overview || "To be confirmed.",
    "",
    "2. OBJECTIVES",
    brief.objectives || "To be confirmed.",
    "",
    "3. SCOPE",
    "In Scope:",
    ...(brief.scopeIn.length > 0
      ? brief.scopeIn.map((item) => `  - ${item}`)
      : ["  - To be confirmed"]),
    ...(brief.scopeOut.length > 0
      ? ["Out of Scope / Not Requested:", ...brief.scopeOut.map((s) => `  - ${s}`)]
      : []),
    "",
    "4. EVIDENCE-BACKED REQUIREMENTS",
    `Confirmed (${confirmed.length}):`,
    ...(confirmed.length > 0
      ? confirmed.map(
          (r) =>
            `  [CONFIRMED] ${r.label} — Client quote: "${r.clientQuote ?? "none"}"`
        )
      : ["  - None confirmed yet"]),
    ...(unclear.length > 0
      ? [
          `Unclear (${unclear.length}):`,
          ...unclear.map(
            (r) =>
              `  [UNCLEAR] ${r.label} — Client quote: "${r.clientQuote ?? "none"}"`
          ),
        ]
      : []),
    ...(missing.length > 0
      ? [
          `Missing (${missing.length}):`,
          ...missing.map((r) => `  [MISSING] ${r.label} — nothing said`),
        ]
      : []),
    "",
    "5. DELIVERABLES CHECKLIST",
    ...(activeDeliverables.length > 0
      ? activeDeliverables.map((d) => `  [ ] ${d.title} (${d.status})`)
      : ["  - No deliverables added yet"]),
    "",
    "6. ASSUMPTIONS & TO BE CONFIRMED",
    ...(brief.assumptions.length > 0
      ? brief.assumptions.map((a) => `  - ${a}`)
      : ["  - None listed"]),
    "",
    "7. CLARIFICATION QUESTIONS FOR THE CLIENT",
    ...(sortedQuestions.length > 0
      ? sortedQuestions.map(
          (q, idx) => `  ${idx + 1}. [${q.priority}] ${q.question}`
        )
      : ["  - No clarification questions added yet"]),
    "",
    "8. ORIGINAL CLIENT MESSAGE (PRESERVED VERBATIM)",
    originalMessage ? `"${originalMessage}"` : "(No original message provided)",
  ];

  return lines.join("\n");
}

export function formatQuestionsForClient(
  questions: ClarificationQuestion[]
): string {
  const priorityOrder: PriorityLevel[] = ["High", "Medium", "Low"];
  const sorted = [...questions].sort(
    (a, b) =>
      priorityOrder.indexOf(a.priority) - priorityOrder.indexOf(b.priority)
  );
  if (sorted.length === 0) return "";
  return [
    "Hi! Thanks for sharing your project idea. Before we start, could you clarify a few quick details?",
    "",
    ...sorted.map((q, i) => `${i + 1}. ${q.question}`),
    "",
    "Once confirmed, I'll update the project brief and share the timeline.",
  ].join("\n");
}

export function downloadBriefAsPdf(params: {
  brief: BriefDraft;
  requirements: ExtractedRequirement[];
  questions: ClarificationQuestion[];
  originalMessage: string;
  isDemonstration: boolean;
}): void {
  const { brief, requirements, questions, originalMessage, isDemonstration } =
    params;

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed = 24) => {
    if (y + needed > pageHeight - 52) {
      doc.addPage();
      y = 52;
    }
  };

  const addHeading = (text: string) => {
    ensureSpace(32);
    y += 8;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(185, 81, 45); // Burnt Orange #B9512D
    doc.text(text.toUpperCase(), margin, y);
    y += 6;
    doc.setDrawColor(232, 216, 195); // Warm Beige
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  const addParagraph = (
    text: string,
    options?: { bold?: boolean; italic?: boolean; size?: number; color?: [number, number, number] }
  ) => {
    const size = options?.size ?? 10.5;
    const style = options?.bold
      ? "bold"
      : options?.italic
      ? "italic"
      : "normal";
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    const [r, g, b] = options?.color ?? [41, 42, 39];
    doc.setTextColor(r, g, b);

    const wrapped = doc.splitTextToSize(text, maxWidth) as string[];
    for (const line of wrapped) {
      ensureSpace(16);
      doc.text(line, margin, y);
      y += size * 1.45;
    }
    y += 4;
  };

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(41, 42, 39);
  doc.text(brief.projectName || "Project Brief", margin, y);
  y += 20;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(110, 104, 96);
  doc.text(
    `BriefReady Document  |  Type: ${PROJECT_TYPE_LABELS[brief.projectType]}  |  Generated: ${new Date().toLocaleDateString()}`,
    margin,
    y
  );
  y += 16;

  if (isDemonstration) {
    addParagraph(
      "DEMONSTRATION DATA: Generated from Team DeCoders Round 1 Static Reference Example.",
      { bold: true, size: 9.5, color: [185, 81, 45] }
    );
  }

  addHeading("Overview & Objectives");
  addParagraph(brief.overview || "Overview: To be confirmed.");
  if (brief.objectives) {
    addParagraph(`Objectives: ${brief.objectives}`);
  }

  addHeading("Scope");
  if (brief.scopeIn.length > 0) {
    brief.scopeIn.forEach((item) => addParagraph(`• ${item}`));
  } else {
    addParagraph("• In-scope items to be confirmed.");
  }
  if (brief.scopeOut.length > 0) {
    addParagraph("Out of Scope / Not Requested:", { bold: true });
    brief.scopeOut.forEach((item) => addParagraph(`• ${item}`));
  }

  addHeading("Confirmed & Flagged Requirements");
  if (requirements.length === 0) {
    addParagraph("No analysed requirements recorded yet.");
  } else {
    requirements.forEach((r) => {
      const tag = r.category.toUpperCase();
      const quoteText = r.clientQuote ? ` — Client quote: "${r.clientQuote}"` : " — nothing said";
      addParagraph(`[${tag}] ${r.label}${quoteText}`);
    });
  }

  addHeading("Deliverables Checklist");
  const activeDeliverables = brief.deliverables.filter((d) => d.included);
  if (activeDeliverables.length === 0) {
    addParagraph("No deliverables selected yet.");
  } else {
    activeDeliverables.forEach((d) => {
      addParagraph(`[ ] ${d.title} (${d.status})`);
    });
  }

  addHeading("Assumptions & Open Decisions");
  if (brief.assumptions.length === 0) {
    addParagraph("None listed.");
  } else {
    brief.assumptions.forEach((a) => addParagraph(`• ${a}`));
  }

  addHeading("Clarification Questions for Client");
  const priorityOrder: PriorityLevel[] = ["High", "Medium", "Low"];
  const sortedQ = [...questions].sort(
    (a, b) =>
      priorityOrder.indexOf(a.priority) - priorityOrder.indexOf(b.priority)
  );
  if (sortedQ.length === 0) {
    addParagraph("No clarification questions added.");
  } else {
    sortedQ.forEach((q, idx) => {
      addParagraph(`${idx + 1}. [${q.priority}] ${q.question}`);
    });
  }

  addHeading("Original Client Message (Verbatim)");
  addParagraph(
    originalMessage ? `"${originalMessage}"` : "(No original message provided)",
    { italic: true, size: 9.5, color: [85, 82, 76] }
  );

  const safeSlug = (brief.projectName || "briefready-brief")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  doc.save(`${safeSlug || "briefready-brief"}.pdf`);
}
