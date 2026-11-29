# ScaleMatrix AI

A local Next.js App Router landing page.

## Development

```sh
npm install
npm run dev
```

Open http://127.0.0.1:3000.

## Project structure

- `app/page.jsx` — assembles the landing page sections.
- `app/layout.jsx` — metadata, `next/font` (Inter Tight, Instrument Serif, JetBrains Mono), root layout.
- `app/globals.css` — design tokens, reveal system, responsive styles and the reduced-motion fallback.
- `components/` — header, hero, console, marquee, results, engine story, application, footer, dialogs.
- `components/MotionProvider.jsx` — starts site-wide motion; `components/SiteInteractions.jsx` handles the form and dialogs.
- `lib/motion/` — shared motion core: one rAF `ticker`, Lenis smooth scroll + scroll effects (`index.js`), canvas lifecycle (`canvas.js`), pointer/scroll state (`input.js`).
- `lib/scenes/` — canvas scenes: `heroField` (living prospect field), `outreach` (hero film), `avatar3d` (three.js 3D character used in the film, loaded on demand), `story` (scroll-driven particle morph).
- `lib/interactions.js` — form progression and dialog event handlers, with cleanup.
- `public/` — logo and favicon SVG assets.

## Motion

Smooth scrolling uses [Lenis](https://lenis.darkroom.engineering). Canvases only render while on screen and are capped at 2x DPR. With `prefers-reduced-motion`, smooth scroll, reveals and the pinned story are disabled and the canvases draw a single still frame.

## Commands

- `npm run dev` — local development server.
- `npm run build` — verify and create a production build.
- `npm start` — serve the production build.
- `npm run format` — format project files.
- `npm run format:check` — check formatting without changing files.

## Preview integrations

Video playback and legal content are placeholders. Booking is embedded with Calendly at https://calendly.com/kariakistephen/30min. Completed applications are sent through the server-side Resend API route.

## Application emails (Resend)

Copy `.env.example` to `.env.local`. Set `RESEND_API_KEY`. Optionally set `RESEND_FROM_EMAIL` (a verified sender) and `APPLICATION_TO_EMAIL` (your receiving inbox); defaults are `ScaleMatrix AI <applications@scalematrixai.com>` and `stephen@scalematrixai.com`. Restart the development server after changing environment variables. These values are server-only; do not prefix them with `NEXT_PUBLIC_`.

The contact step submits four fields (name, email, phone, company) to `POST /api/applications`, then opens embedded Calendly immediately. Revenue and service-focus questions have been removed. Email delivery runs independently: a missing key, provider outage, or timeout cannot block booking. The page reports email delivery only after Resend accepts it. Calendly receives name/email prefill. The applicant address is set as Reply-To. No confirmation email is sent to the applicant. Identical submissions within an hour share a Resend idempotency key. Live delivery requires your Resend configuration.

## Class registration (Supabase + Resend)

`/training/register` collects name, email, WhatsApp number, country, whether the student has learned automation before (with tools used) and an optional goal. `POST /api/training/registrations` saves the row to the `sm_training_registrations` Supabase table, then sends the student a confirmation email through Resend with the start date, the WhatsApp community link and the class schedule PDF attached (`assets/training/ScaleMatrix_AI_Student_Schedule.pdf`; replace that file to change the schedule).

Setup: run `supabase/migrations/001_training_registrations.sql` once in the Supabase SQL Editor, then set `SUPABASE_URL` and `SUPABASE_SECRET_KEY` (server-only) alongside the Resend variables. Registering again with the same email updates the existing row; a repeat within the hour does not send a second email. The registration is saved first, so an email failure never loses a student: the page tells them their place is saved, and `confirmation_sent_at` stays empty for that row.

### Weekly class pages and submissions

`/training/week-1`, `/training/week-2`, … (up to `week-24`) each show that week's YouTube recording (one video or several parts), the lecture notes with screenshots, and the assignment with a submission form. The pages are written from the dashboard's **Training** page and read from the `sm_training_weeks` table on every request, so publishing or editing a week needs no deploy. A week that is not published shows "not out yet". The pages are `noindex` and are not in the sitemap: students reach them from the link shared in the group.

Students submit with the email they registered with. `POST /api/training/submissions` checks it against `sm_training_registrations` and saves the text and up to five links to `sm_training_submissions`; anyone else is pointed to the registration page. Screen recordings are submitted as links (Loom, Google Drive, unlisted YouTube), not uploaded. Submitting again adds a new row rather than replacing the earlier one, up to ten per student per week.

Each week's form is built on the dashboard like a Google Form: questions with a short answer, paragraph, multiple choice, checkboxes, dropdown or link, each required or optional and optionally with a picture. A week with no questions shows a general answer box and link fields. Every form also asks for the link to the student's LinkedIn post about the week, which is required. Answers are checked on the server against the questions as stored. The student's email is remembered in the browser's local storage for the next week.

Scores are entered on the dashboard and emailed to the student from there; the website does not show them.

Setup: run `supabase/migrations/002_training_weeks.sql` and then `supabase/migrations/003_training_questions_scores.sql` once each in the Supabase SQL Editor. The first creates both tables and the public `training-notes` storage bucket that holds the screenshots; the second adds the questions, LinkedIn link and score columns.

## Embedded booking

`components/CalendlyBooking.jsx` mounts a React-owned Calendly iframe when an application reaches the booking step. It does not depend on an external widget-loader script. `lib/booking.js` supplies the current embed domain, Inline embed mode, and encoded invitee fields. Visitors select a time and confirm on the same page. The application expands to fit the calendar, with explicit desktop and mobile heights. A Reload calendar button remounts a stalled frame. An optional external link is available if a browser blocks the widget. Booking confirmation is shown only after a Calendly event from the embedded iframe. This UI confirmation is not a server-side booking record or webhook integration.

## Local and production form origins

`ALLOWED_ORIGINS` is a server-only, comma-separated list in `.env.local`. It includes localhost:3000, 127.0.0.1:3000, and the HTTP/HTTPS versions of scalematrixai.com and www.scalematrixai.com. Copy the same variable into your production host's environment configuration and restart or redeploy that server for it to take effect. Origin matching remains exact; unrelated domains are not permitted.

## Mobile and positioning

The page presents ScaleMatrix AI as a lead-generation and outreach agency for growing businesses, with an outcome-led headline about qualified sales meetings. Mobile layouts support narrow phones, stacked contact inputs, readable input sizes without iOS zoom, touch-friendly buttons, and an inline Calendly calendar. Production environment variables must be configured on the production host separately from `.env.local`; this repository does not automatically deploy changes.
