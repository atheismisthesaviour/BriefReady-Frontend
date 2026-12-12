import type { SampleRequest } from '../types'

export const SAMPLE_REQUESTS: readonly SampleRequest[] = [
  {
    id: 'bakery-vague',
    title: '1. Vague bakery one-liner',
    text: 'Hey! Can you build a modern website for my bakery quickly? Something simple and clean, maybe with a few pages. Need it ASAP.',
  },
  {
    id: 'yoga-detailed',
    title: '2. Detailed yoga studio request',
    text: 'Hi, we run a small yoga studio and want a 4 page website. We need a Home page, Classes page, About page and Contact page. There should be a contact form with name, email and preferred class fields. We will provide the photos and our logo, and you will write the copy. Budget is $1,200 and we want to launch by 15 March.',
  },
  {
    id: 'clinic-refusals',
    title: '3. Clinic site with clear refusals',
    text: "Need a website for our dental clinic. No blog, no shop and no login, but we need an enquiry form and our contact details. We'll send our brand guidelines and logo. Launch before 30 April.",
  },
  {
    id: 'portfolio-doubt',
    title: '4. Architect portfolio with maybes',
    text: 'I want a minimal portfolio website with a gallery and maybe a blog later. Not sure about a contact form yet. Make it look nice and better than our current site soon.',
  },
  {
    id: 'cafe-contradiction',
    title: '5. Cafe request with contradiction',
    text: 'Build a website for our cafe. We need a shop to sell coffee beans online. Actually, no shop for now, just our address and phone number. Budget is ₹35,000.',
  },
  {
    id: 'saas-landing',
    title: '6. SaaS landing page with Figma',
    text: 'We need a 1 page landing page for our analytics tool. We have Figma mockups ready. Must include a signup form with work email field, and user accounts / login. Target date: 2026-06-01. Done when all forms submit to our CRM and two rounds of revisions are approved.',
  },
  {
    id: 'tutor-negated-request',
    title: '7. Tutor site with "don\'t forget"',
    text: "Please make a website for my maths tutoring classes. Don't forget a contact form and my phone number. No blog needed. Budget is tight.",
  },
  {
    id: 'agency-shortforms',
    title: '8. Agency brief with short forms',
    text: 'Need an MVP website for a legal firm by EOW. Include Home page, Services page and Contact page, plus CMS so we can update copy ourselves. Clean UI, etc.',
  },
  {
    id: 'photographer-caps',
    title: '9. Photographer ALL CAPS message',
    text: "BUILD A WEBSITE WITH A GALLERY AND A CONTACT FORM. DON'T NEED A SHOP OR LOGIN. I WILL SEND MY LOGO AND PHOTOS. LAUNCH WITHIN 3 WEEKS.",
  },
  {
    id: 'craft-store-mixed',
    title: '10. Handmade store mixed cues',
    text: 'We want an online store to sell ceramics, maybe with a gallery too if possible. Visitors need login to track orders. We have our logo and product photos, budget is £2,500, and we want a simple look.',
  },
] as const
