Create a file named BRIEFREADY_MASTER_PLAN.md in the root folder of this project.

This file will contain the complete development specification for BriefReady.

Include these sections:

1. Project overview and purpose.
2. Technology stack: Next.js, React, TypeScript and Tailwind CSS.
3. Complete design system with the approved colours:
   - Burnt Orange: #B9512D
   - Cream: #F8F0E3
   - Charcoal: #292A27
   - Warm Beige: #E8D8C3
   - Soft Coral: #D98262
4. All seven application pages:
   - Landing Page
   - Dashboard / Workspace
   - Request Input
   - Analysis Results
   - Brief Editor
   - Clarification Questions
   - Final Preview & Export
5. Navigation and user journey between all pages.
6. Landing page scroll-reveal animation and the bird mascot travelling between the three feature cards.
7. Responsive design for desktop, tablet and mobile.
8. Functional requirements for every page.
9. Component structure and reusable UI elements.
10. Integration requirements for the TypeScript analysis engine.
11. Privacy requirements: never send the original client message to an optional AI suggestion service.
12. Testing, error handling and deployment requirements.

Important project rules:
- Keep the landing page design consistent with the approved Google Stitch design.
- Keep all seven application screens connected through working navigation.
- Do not create fake analysis results and present them as real.
- Keep the original client wording traceable in confirmed requirements.
- Build the frontend so it can integrate with the backend team's analysis engine.
- Use a clean, maintainable project structure.

Write this file as a detailed development blueprint. Do not start implementing the website yet. First create and save the Markdown file.

Read `BRIEFREADY_MASTER_PLAN.md` carefully and use it as the main project specification. Build the complete BriefReady website in the existing project.

Follow these page-by-page requirements:

## 1. Landing Page
- Create a clean, attractive landing page with a navbar, BriefReady logo, hero headline, short description and Get Started button.
- Use the agreed cream and burnt-orange colour palette.
- Below the hero, show three feature cards side by side:
  1. Understand Client Requests
  2. Identify Missing Requirements
  3. Create Clear Project Briefs
- Add small, faded floating UI decorations around the cards.
- Include a small, elegant bird mascot that can later be animated to fly between the three cards as the user scrolls.
- Cards should reveal upward as the user scrolls, then remain in their normal positions.
- Add a final CTA section and footer.
- Keep the hero compact so users can see the cards without excessive scrolling.

## 2. Dashboard / Workspace
- Create a workspace where users can start a new project or open an existing one.
- Show project cards with project name, date and status.
- Include a clear New Project button.
- If project saving is not implemented yet, make this limitation clear rather than pretending projects are saved.

## 3. Request Input Page
- Provide a large text area where users can paste the original client message.
- Include an optional project type selector.
- Add a clear Analyse Request button.
- Show helpful placeholder text and basic validation for empty input.
- Preserve the original client message without changing its wording.

## 4. Analysis Results Page
- Display analysis results in three clearly separated categories:
  - Confirmed: requirements explicitly supported by the client's message.
  - Unclear: requirements that are vague or need clarification.
  - Missing: important requirements not mentioned.
- Show the exact original client wording that supports every Confirmed requirement.
- Make the evidence easy to inspect.
- Provide a way to continue to the Brief Editor.
- Do not invent analysis results. Connect to the real analysis engine when available; until then, clearly label any demonstration data.

## 5. Brief Editor Page
- Display the generated project brief in an editable layout.
- Include sections such as project overview, objectives, scope, requirements, deliverables and assumptions.
- Allow users to edit the brief content.
- Make it easy to review and update information before continuing.

## 6. Clarification Questions Page
- Display questions generated from unclear and missing requirements.
- Organise questions by priority, such as High, Medium and Low.
- Allow users to edit, add and delete questions.
- Make the questions clear and suitable for sending to a client.
- Provide a Continue button to reach the final preview.

## 7. Final Preview & Export Page
- Display the complete project brief in a clean, professional document-style layout.
- Include the edited brief, deliverables checklist and clarification questions.
- Provide Copy and Download PDF options.
- Ensure the exported document is readable and properly formatted.

## User Journey
Implement this navigation flow:

Landing Page → Dashboard / Workspace → Request Input → Analysis Results → Brief Editor → Clarification Questions → Final Preview & Export.

The Analyse button should show a short loading state and then take the user directly to Analysis Results. Do not make the user scroll to find results.

## Design Requirements
- Burnt Orange: `#B9512D`
- Cream: `#F8F0E3`
- Charcoal: `#292A27`
- Warm Beige: `#E8D8C3`
- Soft Coral: `#D98262`
- Use muted green for Confirmed, amber for Unclear and muted coral for Missing.
- Use clean typography, rounded cards, subtle shadows and smooth transitions.
- Keep all seven pages visually consistent.
- Make the website responsive for desktop, tablet and mobile.

## Technical Requirements
- Use Next.js, React, TypeScript and Tailwind CSS.
- Keep components reusable and code organised.
- Prepare the frontend for integration with the team's TypeScript analysis engine.
- Do not send the original client message to an external AI service. Any optional AI suggestion service may receive only project type and checklist labels.
- Do not fabricate backend functionality or claim that something is saved, analysed or exported unless it actually works.
- Add sensible loading, empty and error states.
- Test the main navigation and interactions.

First inspect the existing project and reference designs. Then implement the website. Preserve `BRIEFREADY_MASTER_PLAN.md` so I can edit it later. If any requirement is unclear or conflicts with the existing project, ask me before making assumptions.

When finished, explain what you implemented, what is functional, what still needs backend integration, and how to run the project.