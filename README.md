---
title: ATS Buddy
emoji: 📄
colorFrom: gray
colorTo: yellow
sdk: docker
app_port: 3005
pinned: false
---

# ATS Buddy

A little clarity for your next career move. A complete, responsive React 19 + TypeScript frontend for private resume-readiness checks, role alignment, job discovery, and skill-gap analysis.

## Run

Requires Node.js **22.13 or newer** (for the current PDF.js version).

```sh
npm install
npm run dev
```

The development server binds to `0.0.0.0:5173` for the workspace preview. To produce and serve a production build:

```sh
npm run build
npm run preview
```

All fonts are self-hosted. Their SIL Open Font Licenses are included in `public/fonts/`. There are no runtime font-CDN, analytics, or tracking requests.

## The product flow

| Route               | Screen                                                                                                    |
| ------------------- | --------------------------------------------------------------------------------------------------------- |
| `#/`                | Minimal landing page with a staggered, element-by-element fade-out                                        |
| `#/upload`          | PDF/DOCX selection, drag-and-drop, validation, optional Ollama connection                                 |
| `#/job-description` | Target role, company, description, or general-readiness analysis                                          |
| `#/dashboard`       | Readiness, parseability, skill and experience alignment, job fit, recommendations                         |
| `#/jobs`            | Source-ready job recommendations with search, filtering, sorting, pagination, and lightweight saved roles |
| `#/skills`          | Derived distribution, skill comparison, and backend-ready YouTube learning panel                          |

The landing page stays separate from the application shell. Every subsequent screen follows the supplied `#Main` / `#navbar` / `#curved` structure: a charcoal outer frame, a compact icon rail, and a rounded cream workspace. The desktop rail is 10% wide with a 75px minimum, and the cream canvas is 95dvh tall with 2.5dvh vertical insets and 16px corners. Content scrolls inside the canvas while the rail stays fixed. Onboarding keeps its visible progress indicator and centered upload/role forms inside this same frame. There is no full-width sidebar, collapsing navigation, mobile drawer, or bottom-navigation bar.

Use **Take a look inside** on the landing page or **Explore a sample report** on the upload page to explore all workspace screens without supplying a resume.

## What works without a backend

- PDF and DOCX file selection, drag-and-drop, extension/signature validation, and a 10 MB size limit.
- Real local text extraction using PDF.js and Mammoth. PDF workers are bundled locally and loaded only when needed.
- Text-based readiness checks and recognized-skill comparison against the supplied job description.
- Separate general-readiness mode. Job-specific metrics are **not assessed**, rather than fabricated, when no target role is supplied.
- Experience comparison only when both documents explicitly state comparable years of experience.
- Skill percentages derived from the comparison, with rounding that always totals 100%.
- Actionable recommendations, an inspectable weighted checklist, score explanations, and a downloadable text report.
- Functional job search, multi-field filters, sorting, pagination, saved-for-this-visit roles, detail previews, and target-role selection using clearly labeled sample data.
- Empty, loading, error, and ready UI states for optional integrations.
- Minimal transparent-track scrollbars for vertical and horizontal overflow, keyboard-accessible scrolling regions, and reduced-motion support.

### Honest limits

These are **indicative text-based checks**, not a score from an ATS vendor, a verification of skill proficiency, or a prediction of a hiring outcome. The skill dictionary is intentionally bounded. Unknown roles, synonyms, negated statements, complex layouts, and unusual section headings may need manual review. Parseability is a text-extraction heuristic, not a simulation of a vendor's parser.

Scanned/image-only and password-protected PDFs need a readable/unlocked version. Files with more than 40 PDF pages are rejected. DOCX layout and page counts are not evaluated. The model panel manages connection/download status; built-in analysis does not depend on, or pretend to use, an LLM.

Sample companies and vacancies are fictional. Sample match scores are illustrative and are not presented as results for an uploaded resume. There are no invented YouTube videos, thumbnails, titles, channels, or durations.

## Optional backend integrations

No backend was supplied, so integrations default to **disabled**. Copy `.env.example` to `.env.local` when real services are available:

```dotenv
VITE_API_ENABLED=true
VITE_API_BASE_PATH=/api
BACKEND_PROXY_TARGET=http://127.0.0.1:8000
VITE_GITHUB_URL=
VITE_OLLAMA_MODEL=llama3.2:3b
```

`BACKEND_PROXY_TARGET` is consumed only by the Vite development server. Browser requests use a relative `/api` path. In production, configure your web server to proxy `/api` to the real backend. Do not put API keys, provider credentials, or private tokens in `VITE_*` variables or frontend code.

The frontend adapter is isolated in `src/services/api.ts`. The following are **new, documented integration contracts**, not claims about an existing backend.

### Job recommendations

`GET /api/jobs?skills=React%2CTypeScript&title=Frontend+Developer`

```ts
{
  jobs: Array<{
    id: string;
    title: string;
    company: string;
    location: string;
    workType: 'Remote' | 'Hybrid' | 'On-site';
    employment: string;
    salary: string | null;
    match: number; // finite 0–100, computed by your actual service
    source: string; // legitimate original provider
    url: string; // HTTPS original listing
    description: string;
    skills: string[];
    postedAt?: string;
  }>;
}
```

The backend must use legitimate job sources and return the actual provider and original URL. The frontend rejects malformed jobs, out-of-range scores, and non-HTTPS listing URLs. No application is ever submitted from ATS Buddy. The local sample dataset is kept separately in `src/data/demo.ts` and explicitly labeled in the UI.

### YouTube learning

`GET /api/learning/videos?skills=Docker%2CCI%2FCD`

```ts
{
  videos: Array<{
    id: string;
    title: string;
    channel: string;
    thumbnailUrl: string; // actual HTTPS ytimg.com / youtube.com thumbnail
    youtubeUrl: string; // actual HTTPS youtube.com / youtu.be video URL
    durationSeconds?: number;
    skill: string;
  }>;
}
```

Use a real video-search provider on the backend. Keep credentials there. The frontend consumes actual metadata, validates URL hosts, and shows a true unavailable/empty/error state when no service or results exist. Direct YouTube **search links** are separately identified as search links, not curated video recommendations. There is no mark-as-learned or completion-tracking feature.

### Ollama

`GET /api/ollama/status`

```ts
{
  installed: boolean;
  ready: boolean;
  model: string | null;
  version?: string;
}
```

`POST /api/ollama/pull` with JSON `{ "model": "llama3.2:3b" }`.

The response is newline-delimited JSON (`application/x-ndjson`):

```json
{"status":"pulling model","completed":25000000,"total":100000000}
{"status":"success"}
```

An error event may contain `{ "error": "A useful message" }`. Downloads are cancellable. Percentage progress is shown only when the service supplies real byte counts. After the stream completes, the frontend checks `/ollama/status` again and shows **Model ready** only if the status confirms success. Without a service, it never claims a model was installed or downloaded.

### Documentation URL

No GitHub project URL was supplied. Set `VITE_GITHUB_URL` to the actual HTTPS GitHub repository. Alternatively, View Docs opens a small configuration dialog where a repository link can be saved only in the current browser. No repository URL is invented.

## Privacy and storage

Resume files and extracted text stay in this tab's memory. Local analysis does not upload them. Refreshing clears real resumes and reports. UI preferences and a documentation link may be stored in localStorage; only the fact that a sample workspace was opened may be stored in sessionStorage.

When explicitly enabled, optional job/learning services receive recognized skill names and a role title, **not the resume file**. Connected services have their own privacy requirements. The privacy dialog explains this behavior, and clearing a workspace requires confirmation.

## Design foundation

- Reference-led frame: charcoal `#202020` surrounds the application and forms the icon rail. The inset workspace is cream `#f6efda`, with white `#ffffff` cards, charcoal typography, and restrained sand/sage state indicators.
- Active navigation uses a dark-gray `#353535` surface, cream icon, and a 4px cream indicator at the left edge. The configurable GitHub control stays at the bottom of the rail, including on mobile.
- Semantic tokens keep forms, dialogs, tables, empty states, and tooltips readable on the cream surface. Container-based layouts respond to the actual remaining workspace width rather than shrinking desktop components.
- Self-hosted DM Sans and DM Mono, reusable color/radius/motion tokens, consistent controls, and clear hierarchy.
- Custom SVG score rings and data-derived donut chart; no chart or animation library.
- Landing elements disappear independently in a short staggered opacity-only sequence. There is no button expansion, full-screen morph overlay, or animated logo repositioning. Reduced-motion users enter the workspace immediately.
- Transparent scrollbar tracks, slim rounded thumbs, no arrows, Firefox-compatible colors, and touch/keyboard scrolling without page-wide horizontal overflow.

## Project structure

```text
src/
  components/       Shared UI, shell, onboarding frame, charts, Ollama, learning
  pages/            All six screens
  lib/              Resume extraction, heuristic analysis, skill dictionary,
                    navigation, transient workspace state, utilities
  services/api.ts   Optional integration boundary and response checks
  data/demo.ts      Explicitly separated sample fixtures
  styles/           Foundation, journey, workspace, page and responsive styles
  tests/            Unit tests for checks, comparisons, validation and services
tests/
  application.spec.ts    End-to-end browser flows and responsive checks
  accessibility.spec.ts Automated desktop/mobile WCAG checks
  theme.spec.ts         Frame geometry, rail, and surface checks
  layout.spec.ts        Inner scrolling and narrow-canvas tooltip checks
  fixtures/             Synthetic PDF and DOCX files, not personal resumes
```

## Quality checks

```sh
npm test                  # 29 unit tests
npx playwright install chromium
npx playwright install-deps chromium  # Linux, if browser libraries are missing
npm run test:e2e           # Functional, responsive, and accessibility tests
npm run build             # Strict TypeScript and production build
npm audit                 # Dependency advisories
npm run format:check
```

The browser suite exercises real PDF and DOCX extraction, malformed-file errors, upload removal and drag-and-drop, both analysis modes, score explanations, text export, job-table interactions, skill filtering, and unavailable services. Layout checks verify the staggered landing exit, reduced-motion behavior, the 95dvh cream frame, icon-rail geometry and active indicator, the anchored GitHub control, internal scrolling, and tooltip placement on narrow screens. Its responsive sweep covers all six routes at 320, 390, 600, 768, 1024, 1280, and 1440 pixels. Automated axe checks cover all six screens at desktop and mobile sizes; they complement, rather than replace, manual accessibility review.
