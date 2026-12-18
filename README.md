# BriefReady

### Turn vague client requests into clear, actionable project briefs.

**BriefReady** is a web application that helps turn incomplete or
unstructured client requests into organized project briefs. It guides
users through request analysis, clarification, editing, and a final
brief preview---helping teams understand expectations before work
begins.

## Live Demo

**Try BriefReady:** https://brief-ready-eosin.vercel.app/

The live application can be opened in a browser without installing the
project.

## The Problem

Client requests often start with broad statements such as "I need a
modern website" or "Build an app with all the necessary features." These
messages may not explain the intended audience, required functionality,
design direction, deliverables, or other important constraints.

When these details are missing, teams can misunderstand expectations,
spend time repeatedly asking for information, or discover important
requirements too late.

## The Solution

BriefReady provides a guided workflow for reviewing a client request,
identifying information gaps, asking clarification questions, and
organizing the available details into a project brief.

The goal is to make project expectations clearer before development or
design work begins.

## Key Features

-   **Request input:** Submit an unstructured description of a project.
-   **Local request analysis:** Analyze the submitted text using the
    application's deterministic, rule-based analysis engine.
-   **Analysis results:** Review the information identified by the
    engine.
-   **Clarification questions:** Respond to questions intended to
    address missing or unclear details.
-   **Brief editor:** Review and refine the collected project
    information.
-   **Final preview:** View the resulting brief in a structured format.
-   **Guided experience:** Move through the workflow from initial
    request to final brief.

## How It Works

1.  **Enter a request** --- Provide the client's original project
    description.
2.  **Analyze** --- BriefReady processes the request using its local
    analysis rules.
3.  **Review the results** --- Inspect the details and gaps identified
    by the analysis.
4.  **Clarify** --- Answer the questions presented to add or confirm
    information.
5.  **Edit** --- Review and refine the brief.
6.  **Preview** --- Check the structured brief before using it for
    project planning.

## Technology

  Technology                Role
  ------------------------- ----------------------------------------
  Next.js 16 (App Router)   Application framework
  React 19                  User interface
  TypeScript                Application language and type checking
  Tailwind CSS 4            Styling
  npm                       Dependency and script management
  Supabase PostgreSQL        Anonymous session persistence
  Browser session storage   Local recovery cache

The project uses a local, deterministic analysis engine. Normal request
analysis does not require a Gemini, OpenAI, or other external AI API
key. The optional assistant on the Clarification Questions page uses a
server-side OpenAI request only when configured.

## Optional AI Assistant

Copy `.env.example` to `.env.local`. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for browser session persistence. In Supabase Auth settings, enable Anonymous Sign-Ins. The app creates an anonymous session and stores one private brief session per anonymous user under row-level security. Add the same two public values to Vercel for cloud persistence.\n\nThe optional assistant uses `OPENAI_API_KEY` on the server only (never use a `NEXT_PUBLIC_` prefix). `OPENAI_MODEL` is optional and defaults to `gpt-4.1-mini`.

The assistant endpoint accepts only a selected project type and
allowlisted requirement labels/statuses. It builds a privacy-filtered
summary on the server. The original client message, project name,
quotes, contact details, and arbitrary user-entered text are not accepted
or sent to the AI provider. Unknown/custom labels are discarded; if no
safe checklist remains, the request is rejected. The assistant is
optional and suggestions must be reviewed by the user.

## Application Pages

The application includes these routes:

  Route                        Purpose
  ---------------------------- -----------------------------
  `/`                          Landing page
  `/dashboard`                 Main dashboard
  `/request-input`             Enter a client request
  `/analysis-results`          Review analysis results
  `/clarification-questions`   Address missing information
  `/brief-editor`              Edit the brief
  `/final-preview`             Preview the final brief

## Run Locally

### Prerequisites

-   Node.js (LTS recommended)
-   npm

### 1. Clone the project

``` bash
git clone --branch briefready-submission https://github.com/atheismisthesaviour/BriefReady-Frontend.git
cd BriefReady-Frontend
```

### 2. Install dependencies

``` bash
npm install
```

### 3. Start the development server

``` bash
npm run dev
```

Open <http://localhost:3000> in your browser.

### 4. Create a production build

``` bash
npm run build
```

To serve the production build locally:

``` bash
npm run start
```

## Privacy and Data Handling

-   Normal request analysis runs locally in the application; it does not
    rely on an external generative-AI API.
-   Workflow information is kept in browser session storage rather than
    a persistent project database.
-   Session storage is temporary and is scoped to the browser session.
-   Users should avoid entering confidential, personal, or otherwise
    sensitive information into project requests.

## Current Limitations

-   Analysis is based on predefined rules and patterns, so it may not
    understand every complex, implied, or context-dependent requirement.
-   Clarification questions depend on the information gaps detected by
    the current rules.
-   Users may need to review and correct the analysis manually.
-   BriefReady currently uses anonymous session persistence, not named accounts or cross-device synchronization.
-   BriefReady supports requirement clarification; it does not replace
    direct client communication or professional project discovery.

## Future Scope

Possible areas for further development include:

-   Broader and more configurable requirement-detection rules.
-   Optional AI-assisted analysis.
-   Industry-specific clarification templates.
-   Exporting briefs to PDF and other formats.
-   User accounts and persistent project storage.
-   Client/team collaboration.
-   Project estimation and task breakdown.

## Project Goal

**Make project requirements clearer before project development begins.**

BriefReady aims to reduce avoidable ambiguity by helping people turn an
initial client message into a more structured starting point for
discussion and planning.

------------------------------------------------------------------------

**Built by Team DeCoders**\
**NIT Durgapur**\
*Hackathon Project --- BriefReady*
