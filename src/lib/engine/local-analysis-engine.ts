import {
  buildPrivacySafePayload,
  PROJECT_TYPE_LABELS,
  registerAnalysisEngine,
  verifyQuoteInMessage,
} from "./adapter.ts";
import type {
  AnalysisEngineAdapter,
  AnalysisOutput,
  BriefDraft,
  ClarificationQuestion,
  DeliverableItem,
  ExtractedRequirement,
  PriorityLevel,
  ProjectType,
} from "./types.ts";

interface FeatureRule {
  id: string;
  label: string;
  deliverableTitle: string;
  keywords: RegExp;
  summary: string;
  projectTypes?: ProjectType[];
}

interface VagueRule {
  pattern: RegExp;
  label: string;
  reason: string;
  question: string;
  priority: PriorityLevel;
}

interface ChecklistRule {
  id: string;
  label: string;
  summary: string;
  coveredByRegex: RegExp;
  /** Optional condition: only apply this checklist item when relevant to the message */
  relevantWhen?: RegExp;
  /** Optional exclusion: skip if any of these labels are in notRequestedItems */
  skipIfNotRequestedLabel?: string;
  question: string;
  priority: PriorityLevel;
  deliverableTitle?: string;
}

const COMMON_FEATURE_RULES: FeatureRule[] = [
  // Core project-type anchors
  {
    id: "website-build",
    label: "Website build",
    deliverableTitle: "Responsive website build",
    keywords: /\b(a\s+website|website|web\s+site|landing\s+page)\b/i,
    summary: "Client requested a website.",
    projectTypes: ["website", "general"],
  },
  // Products, pricing, collection & brand story
  {
    id: "display-products",
    label: "Product showcase",
    deliverableTitle: "Product listing & display pages",
    keywords: /\b(display\s+(?:our\s+)?products|product\s+pages?|products\s+page|our\s+products|products)\b/i,
    summary: "Website must display the client's products.",
  },
  {
    id: "display-prices",
    label: "Pricing display",
    deliverableTitle: "Product / service pricing display",
    keywords: /\b(prices|pricing|price\s+list|rates)\b/i,
    summary: "Client requested prices to be displayed.",
  },
  {
    id: "brand-story",
    label: "Brand story section",
    deliverableTitle: "Brand story / About section",
    keywords: /\b(brand\s+story|our\s+story|about\s+us|company\s+story)\b/i,
    summary: "Client requested a brand story section.",
  },
  {
    id: "browse-collection",
    label: "Collection browsing",
    deliverableTitle: "Collection browsing experience",
    keywords: /\b(browse\s+(?:our\s+|the\s+)?collection|browse\s+products|collection\s+page|collection)\b/i,
    summary: "Customers must be able to browse the collection.",
  },
  // Contact & messaging channels
  {
    id: "whatsapp-contact",
    label: "WhatsApp contact",
    deliverableTitle: "WhatsApp contact integration",
    keywords: /\b(whatsapp\s+contact|through\s+whatsapp|via\s+whatsapp|on\s+whatsapp|whatsapp)\b/i,
    summary: "Customers must be able to reach the client via WhatsApp.",
  },
  {
    id: "contact-form",
    label: "Contact form",
    deliverableTitle: "Interactive contact / enquiry form",
    keywords: /\b(contact\s+form|enquiry\s+form|inquiry\s+form|feedback\s+form|a\s+form|forms?)\b/i,
    summary: "Client requested a form on the project.",
  },
  {
    id: "contact-details",
    label: "Contact information",
    deliverableTitle: "Contact information section",
    keywords: /\b(contact\s+information|contact\s+details|contact\s+info|phone\s+number|email\s+address|reach\s+me)\b/i,
    summary: "Client wants their contact information displayed.",
  },
  // Visual & device requirements
  {
    id: "bw-color-scheme",
    label: "Black-and-white colour scheme",
    deliverableTitle: "Black-and-white visual theme",
    keywords: /\b(black\s+and\s+white\s+design|black[\s-]+and[\s-]+white|monochrome\s+design|monochrome)\b/i,
    summary: "Client specified a black-and-white colour scheme.",
  },
  {
    id: "mobile-support",
    label: "Mobile responsiveness",
    deliverableTitle: "Mobile-responsive layout",
    keywords: /\b(work\s+on\s+mobile\s+phones|mobile\s+phones|mobile[\s-]+friendly|mobile\s+responsive|responsive\s+design|smartphones?)\b/i,
    summary: "Website/application must work smoothly on mobile phones.",
  },
  // Client assets & common web features
  {
    id: "client-logo",
    label: "Client supplies logo",
    deliverableTitle: "Logo integration (client-supplied)",
    keywords: /\b((?:i\s+will|i'll|we\s+will|we'll)\s+send\s+(?:the\s+)?logo|have\s+(?:a|the)\s+logo|existing\s+logo|our\s+logo)\b/i,
    summary: "Client stated they will provide the logo.",
  },
  {
    id: "online-payments",
    label: "Online payments",
    deliverableTitle: "Online payment gateway / checkout",
    keywords: /\b(online\s+payments?|payments?|checkout|stripe|razorpay|paypal|e-?commerce|shop|store|cart)\b/i,
    summary: "Online payment or store checkout capability mentioned.",
  },
  {
    id: "blog",
    label: "Blog / articles section",
    deliverableTitle: "Blog / articles section",
    keywords: /\b(blog|articles?|news\s+section)\b/i,
    summary: "Blog or article publishing capability mentioned.",
  },
  {
    id: "login",
    label: "User login / authentication",
    deliverableTitle: "User authentication & accounts",
    keywords: /\b(login|sign\s*-?\s*in|sign\s*-?\s*up|auth(?:entication)?|user\s+accounts?)\b/i,
    summary: "User login or account system mentioned.",
  },
  {
    id: "gallery",
    label: "Image gallery / portfolio",
    deliverableTitle: "Media gallery / portfolio grid",
    keywords: /\b(gallery|portfolio|photo\s+grid)\b/i,
    summary: "Gallery or portfolio showcase mentioned.",
  },
  {
    id: "booking",
    label: "Booking / scheduling",
    deliverableTitle: "Appointment / booking flow",
    keywords: /\b(booking|appointments?|calendar|reservations?)\b/i,
    summary: "Booking or scheduling functionality mentioned.",
  },
  // Web app productivity & collaboration features
  {
    id: "create-tasks",
    label: "Task creation",
    deliverableTitle: "Task creation workflow",
    keywords: /\b(create\s+tasks?|add\s+tasks?|task\s+creation)\b/i,
    summary: "Users can create tasks.",
  },
  {
    id: "assign-tasks",
    label: "Task assignment to team members",
    deliverableTitle: "Team task assignment",
    keywords: /\b(assign\s+(?:them\s+|tasks?\s+)?to\s+(?:team\s*members?|teammates?|users?|staff|members?)|assign\s+tasks?|team\s+assignment)\b/i,
    summary: "Users can assign tasks to team members.",
  },
  {
    id: "set-deadlines",
    label: "Deadline management",
    deliverableTitle: "Task deadline scheduling",
    keywords: /\b(set\s+deadlines?|due\s+dates?|task\s+deadlines?|task\s+scheduling)\b/i,
    summary: "Users can set and manage task deadlines.",
  },
  {
    id: "track-progress",
    label: "Progress tracking",
    deliverableTitle: "Progress tracking view",
    keywords: /\b(track\s+progress|progress\s+tracking|status\s+tracking)\b/i,
    summary: "Users can track task progress.",
  },
  {
    id: "dashboard",
    label: "Dashboard",
    deliverableTitle: "Central overview dashboard",
    keywords: /\b(dashboard|admin\s+panel|analytics|reporting)\b/i,
    summary: "Application includes a central dashboard.",
  },
  {
    id: "email-notifications",
    label: "Email notifications",
    deliverableTitle: "Email notification delivery",
    keywords: /\b(email\s+notifications?|email\s+alerts?|notification\s+delivery|notifications?)\b/i,
    summary: "Application sends email notifications.",
  },
  {
    id: "file-attachments",
    label: "File attachments",
    deliverableTitle: "File upload & attachments",
    keywords: /\b(file\s+attachments?|upload\s+files?|attachments?)\b/i,
    summary: "File attachment capability mentioned.",
  },
  // Branding & Video
  {
    id: "brand-logo-design",
    label: "Logo design",
    deliverableTitle: "Primary logo concepts & vector files",
    keywords: /\b(design\s+(?:a|our|my)?\s*logo|new\s+logo|brand\s+identity|wordmark|logomark)\b/i,
    summary: "Client requested new logo or brand identity design.",
  },
  {
    id: "video-editing",
    label: "Video editing / production",
    deliverableTitle: "Edited video deliverable",
    keywords: /\b(promo\s+video|product\s+video|reel|edit\s+(?:a|the|our)?\s*video|motion\s+graphics|captions?|subtitles?)\b/i,
    summary: "Client requested video editing or motion production.",
  },
];

const VAGUE_RULES: VagueRule[] = [
  {
    pattern: /\b(premium\s+feel|modern|sleek|clean|minimal|attractive|professional|nice|cool|stunning|premium)\b/i,
    label: "Visual direction & feel",
    reason: "Subjective aesthetic phrase needs typography, layout, and visual reference clarification.",
    question: "What typography, layout style, or reference examples match the look you want?",
    priority: "Medium",
  },
  {
    pattern: /\b(quickly|fast|asap|soon|urgent|urgently|right\s+away|immediately)\b/i,
    label: "Performance / speed expectation",
    reason: "Relative speed term ('fast'/'quickly') needs concrete performance or timeline targets.",
    question: "What specific performance or speed expectations do you have?",
    priority: "Medium",
  },
  {
    pattern: /\b(easy\s+to\s+use|user[\s-]+friendly|simple|intuitive)\b/i,
    label: "Usability expectation",
    reason: "Broad usability phrase ('simple'/'user-friendly') needs workflow clarity.",
    question: "Who are the primary users and which main workflow should be simplest?",
    priority: "Medium",
  },
  {
    pattern: /\b(all\s+necessary\s+features|everything\s+needed|full\s+features?|etc\.?)\b/i,
    label: "Open-ended scope",
    reason: "Open-ended phrasing leaves required features undefined.",
    question: "Which specific features are essential for the first release?",
    priority: "High",
  },
];

// Timeline patterns: exact calendar dates vs. stated relative timelines
const EXACT_DATE_REGEX =
  /\b(\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december)(?:\s+\d{4})?|(?:jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s*\d{4})?|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\b/i;

const RELATIVE_TIMELINE_REGEX =
  /\b((?:ready\s+)?before\s+(?:our\s+|the\s+)?launch(?:\s+next\s+(?:month|week))?|(?:by|before)\s+(?:next\s+(?:week|month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|the\s+end\s+of\s+(?:this|next)\s+(?:week|month)|friday|monday|tuesday|wednesday|thursday|saturday|sunday)|within\s+(?:one|two|three|four|five|six|\d+)\s+(?:days?|weeks?|months?)|next\s+(?:week|month|quarter))\b/i;

const CHECKLISTS_BY_TYPE: Record<ProjectType, ChecklistRule[]> = {
  website: [
    {
      id: "pages",
      label: "Page structure & sitemap",
      summary: "Exact number of pages or navigation structure was not specified.",
      coveredByRegex: /\b(\d+\s+pages?|single\s+page|one\s+page|landing\s+page|home\s*,?\s*about|sitemap)\b/i,
      question: "How many pages do you need and how should sections be grouped?",
      priority: "High",
      deliverableTitle: "Page structure & sitemap",
    },
    {
      id: "content",
      label: "Content ownership",
      summary: "Who supplies written copy and brand text was not specified.",
      coveredByRegex: /\b(i\s+will\s+send\s+(?:the\s+)?(?:text|copy|content)|copywriting|write\s+the\s+content|we\s+have\s+(?:the\s+)?text)\b/i,
      question: "Who will provide the written copy and brand text?",
      priority: "High",
    },
    {
      id: "photography",
      label: "Product images & photography",
      summary: "Source of product photography was not specified.",
      relevantWhen: /\b(products?|collection|catalog|shop|store|gallery)\b/i,
      coveredByRegex: /\b(i\s+will\s+send\s+(?:the\s+)?(?:photos|images|pictures)|product\s+photos|photography\s+provided)\b/i,
      question: "Will you supply the product images and photography?",
      priority: "High",
    },
    {
      id: "contact-details",
      label: "Contact details",
      summary: "Contact channels or details were not specified.",
      coveredByRegex: /\b(contact|whatsapp|email|phone|form)\b/i,
      question: "Which contact details or channels should visitors use?",
      priority: "Medium",
    },
    {
      id: "payment-shipping",
      label: "Payment & shipping details",
      summary: "Checkout or shipping expectations for listed products were not settled.",
      relevantWhen: /\b(products?|prices?|collection|shop|store|checkout|e-?commerce)\b/i,
      skipIfNotRequestedLabel: "Online payments",
      coveredByRegex: /\b(no\s+checkout|display\s+only|catalog\s+only|stripe|razorpay|shipping\s+rules?)\b/i,
      question: "Should customers purchase online or only browse products and contact you?",
      priority: "Medium",
    },
    {
      id: "deadline",
      label: "Target deadline",
      summary: "No delivery timeline or launch date was provided.",
      coveredByRegex: /\b(\d+\s+(?:days?|weeks?|months?)|next\s+(?:week|month)|before\s+(?:our\s+|the\s+)?launch|by\s+\w+|deadline)\b/i,
      question: "What is your target launch date?",
      priority: "High",
    },
    {
      id: "budget",
      label: "Budget range",
      summary: "Budget or cost constraint was not mentioned.",
      coveredByRegex: /\b(\$\s*\d+|₹\s*\d+|budget|usd|inr|eur)\b/i,
      question: "Do you have a target budget range for this project?",
      priority: "Medium",
    },
  ],
  web_app: [
    {
      id: "roles",
      label: "User roles & permissions",
      summary: "Roles, permissions, and data visibility for team members were not defined.",
      coveredByRegex: /\b(admin|roles?|permissions?|access\s+control|data\s+visibility)\b/i,
      question: "What roles and permissions should team members have?",
      priority: "High",
    },
    {
      id: "auth-onboarding",
      label: "Authentication & team invitation",
      summary: "Sign-in method and teammate invitation flow were not specified.",
      coveredByRegex: /\b(oauth|sso|google\s+login|invite\s+teammates?|onboarding\s+flow)\b/i,
      question: "Should users be able to invite teammates, and how should they sign in?",
      priority: "High",
    },
    {
      id: "task-statuses",
      label: "Task status definitions",
      summary: "Specific workflow statuses for tasks were not listed.",
      relevantWhen: /\b(tasks?|progress|workflow|status)\b/i,
      coveredByRegex: /\b(to\s*do|in\s+progress|done|statuses?|kanban)\b/i,
      question: "What task statuses should be available?",
      priority: "High",
    },
    {
      id: "notification-triggers",
      label: "Notification triggers & preferences",
      summary: "Events that trigger email notifications were not specified.",
      relevantWhen: /\b(notifications?|alerts?|email)\b/i,
      coveredByRegex: /\b(trigger|when\s+assigned|when\s+due|digest)\b/i,
      question: "Which events should trigger email notifications?",
      priority: "Medium",
    },
    {
      id: "deadline",
      label: "Target deadline",
      summary: "No concrete launch date or timeline was provided.",
      coveredByRegex: /\b(\d+\s+(?:days?|weeks?|months?)|next\s+(?:week|month)|before\s+(?:our\s+|the\s+)?launch|by\s+\w+|deadline)\b/i,
      question: "What is your target launch date for the first release?",
      priority: "High",
    },
    {
      id: "budget",
      label: "Budget & scope limits",
      summary: "Budget expectations were not stated.",
      coveredByRegex: /\b(\$\s*\d+|₹\s*\d+|budget)\b/i,
      question: "What is your budget range for this application?",
      priority: "Medium",
    },
  ],
  logo_branding: [
    {
      id: "logo-variations",
      label: "Logo variations",
      summary: "Needed logo variants (primary, icon mark, monochrome) were not specified.",
      coveredByRegex: /\b(primary|wordmark|icon\s+mark|monochrome|variations?)\b/i,
      question: "Which logo variations do you need (primary mark, icon, monochrome)?",
      priority: "High",
    },
    {
      id: "typography-colors",
      label: "Typography & colour specifications",
      summary: "Font direction and colour palette preferences were not specified.",
      coveredByRegex: /\b(typography|fonts?|black\s+and\s+white|monochrome|colou?rs?|palette)\b/i,
      question: "Do you have preferred colours or typography styles?",
      priority: "Medium",
    },
    {
      id: "formats-platforms",
      label: "File formats & intended platforms",
      summary: "Export formats (SVG, PNG, PDF) and usage platforms were not stated.",
      coveredByRegex: /\b(svg|png|eps|vector|pdf|print|social\s+media|platforms?)\b/i,
      question: "Where will the brand be used and which file formats do you need?",
      priority: "Medium",
      deliverableTitle: "Vector & web logo package (SVG, PNG, PDF)",
    },
    {
      id: "deadline",
      label: "Target deadline",
      summary: "Target completion date was not stated.",
      coveredByRegex: /\b(\d+\s+(?:days?|weeks?)|next\s+(?:week|month)|by\s+\w+|deadline)\b/i,
      question: "When do you need the initial concepts and final files?",
      priority: "High",
    },
  ],
  video_media: [
    {
      id: "duration-platform",
      label: "Duration, platform & aspect ratio",
      summary: "Target length, platform, and aspect ratio (16:9, 9:16) were not specified.",
      coveredByRegex: /\b(\d+\s*(?:sec|seconds?|min|minutes?)|16:9|9:16|vertical|landscape|youtube|instagram|reels?)\b/i,
      question: "How long should the video be and which platform/aspect ratio is it for?",
      priority: "High",
    },
    {
      id: "script-footage",
      label: "Script, storyboard & footage ownership",
      summary: "Who supplies raw footage and script/storyboard was not specified.",
      coveredByRegex: /\b(raw\s+footage|clips?|script|storyboard|i\s+will\s+send)\b/i,
      question: "Will you supply the raw footage and script/storyboard?",
      priority: "High",
    },
    {
      id: "audio-delivery",
      label: "Music, voiceover & delivery format",
      summary: "Music, voiceover, and export format requirements were not stated.",
      coveredByRegex: /\b(voice\s*over|music|mp4|mov|4k|1080p)\b/i,
      question: "Do you need music or voiceover, and which export format do you require?",
      priority: "Medium",
    },
  ],
  general: [
    {
      id: "deliverables-done",
      label: "Definition of done",
      summary: "Exact deliverables and acceptance criteria were not stated.",
      coveredByRegex: /\b(deliverables?|milestone|final\s+output|acceptance)\b/i,
      question: "What exact deliverables need to be handed over for completion?",
      priority: "High",
    },
    {
      id: "inputs",
      label: "Client-provided materials",
      summary: "What assets or information the client will supply is unclear.",
      coveredByRegex: /\b(i\s+will\s+send|i'll\s+send|we\s+will\s+provide|assets?)\b/i,
      question: "Which files, content, or access details will you provide before start?",
      priority: "Medium",
    },
    {
      id: "deadline",
      label: "Target deadline",
      summary: "Target completion date was not specified.",
      coveredByRegex: /\b(\d+\s+(?:days?|weeks?|months?)|next\s+(?:week|month)|deadline|by\s+\w+)\b/i,
      question: "What is your target deadline?",
      priority: "High",
    },
  ],
};

const REFUSAL_REGEX =
  /\b(don't\s+want|do\s+not\s+want|won't\s+need|no\s+(?:need\s+for\s+)?|without|avoid|exclude|skip)\b/i;
const DOUBT_REGEX =
  /\b(maybe|perhaps|later|probably|possibly|might|not\s+sure|eventually|if\s+possible|optional)\b/i;

function splitClauses(message: string): string[] {
  return message
    .split(/(?:[.!?\n;]+|\b(?:but|however|though)\b|,\s*(?=(?:and|or|maybe|no|don't|do\s+not|i\s+(?:need|want|will)|we\s+(?:need|want|will))))/i)
    .map((c) => c.trim())
    .filter(Boolean);
}

/**
 * Infers the most accurate ProjectType when the default "website" selection is
 * passed alongside a clearly app-, branding-, or video-focused request.
 */
export function resolveProjectType(
  originalMessage: string,
  selectedType: ProjectType
): ProjectType {
  if (selectedType !== "website") return selectedType;

  const hasWebAppSignals =
    /\b(task\s+management\s+app|web\s+app(?:lication)?|saas|dashboard\s+and|create\s+tasks|team\s*members?|email\s+notifications?)\b/i.test(
      originalMessage
    ) && !/\bwebsite\b/i.test(originalMessage);
  if (hasWebAppSignals) return "web_app";

  const hasBrandingSignals =
    /\b(design\s+(?:a|our|my)?\s*logo|brand\s+identity|wordmark|logomark)\b/i.test(
      originalMessage
    ) && !/\b(website|web\s+app)\b/i.test(originalMessage);
  if (hasBrandingSignals) return "logo_branding";

  const hasVideoSignals =
    /\b(promo\s+video|product\s+video|edit\s+(?:a|the|our)?\s*video|reels?)\b/i.test(
      originalMessage
    ) && !/\b(website|web\s+app)\b/i.test(originalMessage);
  if (hasVideoSignals) return "video_media";

  return selectedType;
}

/**
 * Derives a meaningful project title from the client's message when the user
 * leaves Project Name blank or enters a trivial greeting/placeholder (e.g. "hi").
 */
export function deriveProjectTitleFromMessage(
  originalMessage: string,
  projectType: ProjectType
): string {
  const typeSuffix = PROJECT_TYPE_LABELS[projectType];
  const namedMatch = originalMessage.match(
    /\b(?:called|named)\s+([A-Z][A-Za-z0-9&' -]{1,36}?)(?=[.,!?\n;]|$|\s+(?:that|which|with|for|and|to)\b)/
  );

  if (namedMatch?.[1]) {
    const brand = namedMatch[1].trim();
    const lowerBrand = brand.toLowerCase();
    const lowerType = typeSuffix.toLowerCase();
    return lowerBrand.includes(lowerType) ? brand : `${brand} ${typeSuffix}`;
  }

  if (/\btask\s+management\s+app\b/i.test(originalMessage)) {
    if (/\bsmall\s+teams?\b/i.test(originalMessage)) {
      return "Small Team Task Management App";
    }
    return "Task Management Web App";
  }

  return `${typeSuffix} Brief`;
}

function formatRequirementForObjective(label: string): string {
  return label
    .replace(/\bwhatsapp\b/gi, "WhatsApp")
    .replace(/^Black-and-white colour scheme$/i, "a black-and-white colour scheme")
    .replace(/^Target timeline$/i, "the stated launch timeline")
    .replace(/^([A-Z])/, (m) => m.toLowerCase())
    .replace(/\bwhatsapp\b/gi, "WhatsApp");
}

export function analyzeLocally(
  originalMessage: string,
  selectedProjectType: ProjectType = "website"
): AnalysisOutput {
  const cleanMsg = originalMessage.trim();
  const projectType = resolveProjectType(originalMessage, selectedProjectType);

  const requirements: ExtractedRequirement[] = [];
  const deliverables: DeliverableItem[] = [];
  const questions: ClarificationQuestion[] = [];
  const notRequestedItems: string[] = [];

  const seenReqLabels = new Set<string>();
  const seenDeliverableTitles = new Set<string>();
  const seenQuestionTexts = new Set<string>();

  const addDeliverable = (item: DeliverableItem) => {
    const key = item.title.toLowerCase();
    if (seenDeliverableTitles.has(key)) return;
    seenDeliverableTitles.add(key);
    deliverables.push(item);
  };

  const addQuestion = (
    question: string,
    priority: PriorityLevel,
    source: "unclear" | "missing",
    relatedLabel?: string
  ) => {
    const key = question.toLowerCase();
    if (seenQuestionTexts.has(key)) return;
    seenQuestionTexts.add(key);
    questions.push({
      id: `local-q-${questions.length + 1}`,
      question,
      priority,
      source,
      relatedLabel,
    });
  };

  if (!cleanMsg) {
    return {
      engineState: "demonstration",
      analyzedAt: new Date().toISOString(),
      projectType,
      requirements: [],
      deliverables: [],
      suggestedQuestions: [],
      notRequestedItems: [],
      privacySafeLabelsPayload: buildPrivacySafePayload(projectType, []),
    };
  }

  // 1. Clause-by-clause extraction (refusal vs doubt vs explicit request)
  const clauses = splitClauses(originalMessage);

  for (const clause of clauses) {
    const isRefusal = REFUSAL_REGEX.test(clause);
    const isDoubt = DOUBT_REGEX.test(clause);

    for (const rule of COMMON_FEATURE_RULES) {
      if (rule.projectTypes && !rule.projectTypes.includes(projectType)) {
        continue;
      }
      const match = clause.match(rule.keywords);
      if (!match) continue;

      const quote = match[0];
      const verified = verifyQuoteInMessage(originalMessage, quote);

      if (isRefusal) {
        if (!notRequestedItems.includes(rule.label)) {
          notRequestedItems.push(rule.label);
        }
        addDeliverable({
          id: `local-del-${deliverables.length + 1}`,
          title: rule.deliverableTitle,
          status: "Not requested",
          clientQuote: verified ? quote : null,
          included: false,
        });
        continue;
      }

      if (seenReqLabels.has(rule.label)) continue;
      seenReqLabels.add(rule.label);

      if (isDoubt || !verified) {
        requirements.push({
          id: `local-req-${requirements.length + 1}`,
          label: rule.label,
          summary: `${rule.label} was mentioned tentatively and needs confirmation.`,
          category: "unclear",
          clientQuote: verified ? quote : null,
          quoteVerified: verified,
          origin: "engine",
          reason: "Tentative wording (e.g. maybe/might/later) signals uncertainty.",
        });
        addDeliverable({
          id: `local-del-${deliverables.length + 1}`,
          title: rule.deliverableTitle,
          status: "To be confirmed",
          clientQuote: verified ? quote : null,
          included: true,
        });
        addQuestion(
          `Should ${rule.label.toLowerCase()} be included in the first release or added later?`,
          "Medium",
          "unclear",
          rule.label
        );
      } else {
        requirements.push({
          id: `local-req-${requirements.length + 1}`,
          label: rule.label,
          summary: rule.summary,
          category: "confirmed",
          clientQuote: quote,
          quoteVerified: true,
          origin: "engine",
        });
        addDeliverable({
          id: `local-del-${deliverables.length + 1}`,
          title: rule.deliverableTitle,
          status: "Confirmed",
          clientQuote: quote,
          included: true,
        });
      }
    }
  }

  // 2. Timeline / deadline recognition (exact date OR relative timeline)
  const exactDateMatch = originalMessage.match(EXACT_DATE_REGEX);
  const relativeTimelineMatch = originalMessage.match(RELATIVE_TIMELINE_REGEX);
  let relativeTimelineText: string | null = null;

  if (exactDateMatch) {
    const quote = exactDateMatch[0];
    if (verifyQuoteInMessage(originalMessage, quote)) {
      seenReqLabels.add("Target timeline");
      requirements.push({
        id: `local-req-${requirements.length + 1}`,
        label: "Target timeline",
        summary: `Client specified target date ("${quote}").`,
        category: "confirmed",
        clientQuote: quote,
        quoteVerified: true,
        origin: "engine",
      });
    }
  } else if (relativeTimelineMatch) {
    const quote = relativeTimelineMatch[0];
    if (verifyQuoteInMessage(originalMessage, quote)) {
      relativeTimelineText = quote;
      seenReqLabels.add("Target timeline");
      requirements.push({
        id: `local-req-${requirements.length + 1}`,
        label: "Target timeline",
        summary: `Client stated a relative timeline ("${quote}"); exact calendar date should be confirmed.`,
        category: "confirmed",
        clientQuote: quote,
        quoteVerified: true,
        origin: "engine",
      });
      addQuestion(
        `You mentioned "${quote}" — what is the exact target launch date?`,
        "High",
        "unclear",
        "Target timeline"
      );
    }
  }

  // 3. Flag vague words independently (without invalidating concrete items in the same sentence)
  for (const vague of VAGUE_RULES) {
    const match = originalMessage.match(vague.pattern);
    if (!match) continue;
    const quote = match[0];
    const verified = verifyQuoteInMessage(originalMessage, quote);
    if (!verified || seenReqLabels.has(vague.label)) continue;

    seenReqLabels.add(vague.label);
    requirements.push({
      id: `local-req-${requirements.length + 1}`,
      label: vague.label,
      summary: `Client used subjective phrasing ("${quote}") that needs clarification.`,
      category: "unclear",
      clientQuote: quote,
      quoteVerified: true,
      origin: "engine",
      reason: vague.reason,
    });
    addQuestion(vague.question, vague.priority, "unclear", vague.label);
  }

  // 4. Check project-type checklist for Missing decisions
  const checklist = CHECKLISTS_BY_TYPE[projectType] ?? CHECKLISTS_BY_TYPE.general;
  for (const item of checklist) {
    if (item.id === "deadline" && seenReqLabels.has("Target timeline")) {
      continue;
    }
    if (item.relevantWhen && !item.relevantWhen.test(originalMessage)) {
      continue;
    }
    if (
      item.skipIfNotRequestedLabel &&
      notRequestedItems.includes(item.skipIfNotRequestedLabel)
    ) {
      continue;
    }
    if (item.coveredByRegex.test(originalMessage)) continue;

    requirements.push({
      id: `local-req-${requirements.length + 1}`,
      label: item.label,
      summary: item.summary,
      category: "missing",
      clientQuote: null,
      quoteVerified: false,
      origin: "engine",
      reason: "Not mentioned in the original message.",
    });

    if (item.deliverableTitle) {
      addDeliverable({
        id: `local-del-${deliverables.length + 1}`,
        title: item.deliverableTitle,
        status: "To be confirmed",
        included: true,
      });
    }

    addQuestion(item.question, item.priority, "missing", item.label);
  }

  // Fallback if a very short message matched no features and no vague words
  if (requirements.length === 0) {
    requirements.push({
      id: "local-req-1",
      label: "Core scope & deliverables",
      summary: "Message does not specify concrete features or deliverables yet.",
      category: "missing",
      clientQuote: null,
      quoteVerified: false,
      origin: "engine",
      reason: "Insufficient explicit detail in the pasted message.",
    });
    addQuestion(
      "Could you describe the main pages, features, and expected outcome?",
      "High",
      "missing",
      "Core scope"
    );
  }

  // 5. Derive structured BriefDraft grounded strictly in verified facts
  const confirmedReqs = requirements.filter((r) => r.category === "confirmed");
  const confirmedNonTimeline = confirmedReqs.filter(
    (r) => r.label !== "Target timeline"
  );
  const unclearOrMissing = requirements.filter((r) => r.category !== "confirmed");
  const derivedTitle = deriveProjectTitleFromMessage(originalMessage, projectType);

  const featureSummary = confirmedNonTimeline
    .map((r) => formatRequirementForObjective(r.label))
    .join(", ");
  const timelineSentence = relativeTimelineText
    ? ` Ready ${relativeTimelineText.replace(/^ready\s+/i, "").replace(/\bour\b/i, "the client's")}.`
    : "";

  const tentativeItems = requirements.filter((r) => r.category === "unclear");
  const overviewText =
    confirmedNonTimeline.length > 0
      ? `Build ${derivedTitle} featuring ${featureSummary}.${
          tentativeItems.length > 0
            ? ` Optional or subjective items (${tentativeItems
                .map((r) => r.label.toLowerCase())
                .join(", ")}) remain To be confirmed.`
            : ""
        }${timelineSentence}`
      : `Draft brief for ${derivedTitle}. Core scope and deliverables remain To be confirmed.`;

  const briefDraft: BriefDraft = {
    projectName: derivedTitle,
    projectType,
    overview: overviewText,
    objectives:
      confirmedNonTimeline.length > 0
        ? `Deliver ${featureSummary} once open clarifications are settled.${timelineSentence}`
        : "To be confirmed.",
    scopeIn: confirmedReqs.map((r) => `${r.label} ("${r.clientQuote}")`),
    scopeOut: notRequestedItems,
    requirementsNote:
      "Confirmed requirements trace directly to verbatim client quotes. Unresolved items remain marked To be confirmed.",
    deliverables,
    assumptions: unclearOrMissing.map((r) => `${r.label}: To be confirmed`),
  };

  return {
    engineState: "demonstration",
    analyzedAt: new Date().toISOString(),
    projectType,
    requirements,
    deliverables,
    suggestedQuestions: questions,
    notRequestedItems,
    briefDraft,
    privacySafeLabelsPayload: buildPrivacySafePayload(projectType, requirements),
  };
}

export const localAnalysisEngine: AnalysisEngineAdapter = {
  id: "briefready-local-rule-engine",
  name: "BriefReady Local Rule Engine",
  analyze(originalMessage: string, projectType: ProjectType = "website") {
    return analyzeLocally(originalMessage, projectType);
  },
};

export function registerLocalAnalysisEngine(): void {
  registerAnalysisEngine(localAnalysisEngine);
}
