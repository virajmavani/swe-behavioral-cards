# SWE Behavioral Interview Prep

A small web app for preparing behavioral interview stories. Write your stories in the
STAR or CURL format, organize them by competency, and practice them as flashcards.
Company presets for Amazon, Google, Meta and Microsoft help you match your stories to
what each company assesses.

Everything is stored in your browser's local storage. There is no account, backend or
database.

## Features

- **Story cards in two formats**
  - **STAR:** Situation, Task, Action, Result
  - **CURL:** Challenge, Understanding, Response, Lesson
- **Competency sets**, chosen from a dropdown:
  - **Default:** Leadership, Teamwork, Problem Solving, Communication, Adaptability
  - **Amazon:** the 16 Leadership Principles
  - **Google:** the "Googleyness & Leadership" attributes
  - **Meta:** the signals assessed in Meta's behavioral interview
  - **Microsoft:** its culture values and leadership principles
  - **Your own sets:** create a set by copying any existing one, then add, rename or
    remove competencies. Each set keeps its own stories.
- **Flashcard practice:** a full-screen practice mode. The front shows the competency
  question and your story title; flip it to check your full story. Supports shuffle,
  filtering by competency, and keyboard controls (Space to flip, ← → to move, Esc to
  close). Open it for the whole set, one competency, or a single story.
- **Settings:** turn auto-save on or off, reset the current set to its preset, or reset
  all data.

## Getting started

Requires Node.js 18.18 or later (20+ recommended).

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

### Scripts

| Command         | What it does                         |
| --------------- | ------------------------------------ |
| `npm run dev`   | Start the dev server (Turbopack)     |
| `npm run build` | Create a production build            |
| `npm run start` | Serve the production build           |
| `npm run lint`  | Run ESLint                           |

## Tech stack

- [Next.js](https://nextjs.org) 15 (App Router) and React 19
- TypeScript
- Tailwind CSS 3
- [Radix UI](https://www.radix-ui.com) primitives (dialog, accordion, tabs, switch)

## Project structure

```
src/
├── app/
│   ├── layout.tsx            # Root layout and app-wide state provider
│   ├── page.tsx              # Main page
│   └── globals.css
├── components/
│   ├── SetSelector.tsx       # Competency set dropdown, new/rename/delete set
│   ├── CompetencySection.tsx # One competency and its story cards
│   ├── CompetencyManager.tsx # Add/edit/delete competency dialog
│   ├── CardEditor.tsx        # STAR/CURL story editor
│   ├── FlashcardPractice.tsx # Flashcard practice mode
│   └── Settings.tsx          # Settings dialog
├── context/
│   └── AppContext.tsx        # App state, actions, local storage and data migration
├── data/
│   └── presets.ts            # Built-in competency sets (Default, Amazon, Google, ...)
├── lib/
│   ├── analytics.ts          # Anonymous usage events (PostHog)
│   ├── backup.ts             # Backup download and restore
│   └── stories.ts            # Story lookup helpers
├── instrumentation-client.ts # Starts analytics in the browser
└── types/
    └── index.ts
```

### Adding or changing a company preset

Presets live in [`src/data/presets.ts`](src/data/presets.ts). Add an entry to the
`presets` array with an `id`, `name`, `summary` and a list of competencies. Users who
already have saved data get new presets automatically the next time they open the app.

Don't change the IDs of existing competencies. Saved stories are linked to them.

## Data and privacy

Stories are saved under the `behavioral-interview-prep` key in your browser's local
storage. They never leave your device, so they won't follow you to another browser or
computer, and clearing site data deletes them. Data saved by older versions of the app
is moved into the Default set automatically.

### Usage analytics

To see whether the app is being used, the deployed site sends anonymous usage events to
[PostHog](https://posthog.com). Only these events are sent:

| Event               | Properties                                    |
| ------------------- | --------------------------------------------- |
| `$pageview`         | PostHog's standard page and browser fields    |
| `story_created`     | `format` (STAR or CURL), `preset`             |
| `story_saved`       | `format`, `preset`                            |
| `practice_started`  | `scope` (set, competency or story), `preset`  |
| `story_viewed`      | `preset`                                      |
| `set_switched`      | `preset`, `custom` (true for your own sets)   |
| `set_created`       | `from_preset`                                 |
| `backup_downloaded` | `stories` (a count)                           |
| `backup_restored`   | none                                          |

`preset` is a built-in set ID such as `amazon`. Story text, titles, and the names of
competencies or custom sets are never sent. Autocapture, session replay, heatmaps and
surveys are turned off in code. PostHog keeps an anonymous random ID in local storage so
it can count returning visitors.

Events are sent to `/relay` on the app's own domain and forwarded to PostHog, by the
proxy rules in [`netlify.toml`](netlify.toml) on Netlify and by the rewrites in
[`next.config.ts`](next.config.ts) elsewhere, so ad blockers that block PostHog's
domains don't drop them. The tracking code is in
[`src/lib/analytics.ts`](src/lib/analytics.ts).

Analytics is off unless the `NEXT_PUBLIC_POSTHOG_KEY` environment variable is set at
build time, so local development sends nothing by default.

## Deployment

The app is deployed on [Netlify](https://www.netlify.com) with the build command
`npm run build` and publish directory `.next`. To turn on usage analytics, set
`NEXT_PUBLIC_POSTHOG_KEY` to the PostHog project API key (it starts with `phc_`) under
Site configuration → Environment variables, then redeploy. The project must be in
PostHog's US region; for the EU region, change the hosts in `netlify.toml`,
`next.config.ts` and `src/lib/analytics.ts`.

Netlify blocks deploys that use a Next.js version with known critical vulnerabilities, so keep `next` up to date.
