# SkillForge LMS: Client

Production-quality React 19 + Vite 8 + TypeScript + Tailwind CSS frontend for the SkillForge LMS API (`server/`).

## Quick Start

```bash
# 1. Start the backend API (runs on port 5000)
cd server
npm run dev

# 2. In a separate terminal, start the frontend client (runs on port 5173)
cd client
npm install
npm run dev
```

Visit [http://localhost:5173](http://localhost:5173) in your browser.

In development, Vite proxies all `/api` requests to `http://localhost:5000`, so the `sf_token` httpOnly cookie stays same-origin without CORS complications.

## Available Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the Vite dev server at `http://localhost:5173` |
| `npm run typecheck` | Strict TypeScript compilation check (`tsc --noEmit`) |
| `npm run lint` | Fast linter (`oxlint src`) |
| `npm run build` | Full typecheck + optimized production build in `dist/` |
| `npm run preview` | Previews the production build locally |

## Application Architecture & Routes

### 1. Public Pages
- `/` – High-converting Landing Page (Hero, Value Props, Multi-Role Showcase, Certificate Verification preview, Call-to-Action)
- `/login` & `/register` – Split-screen responsive auth with animated network illustration, password show/hide, remember me, and form validation
- `/forgot-password` & `/reset-password` – Self-service password recovery flow
- `/verify/:verificationId` – Public certificate verification portal (no authentication required)

### 2. Student Experience
- `/dashboard` – Personalized home with greeting, quick stats, continue-learning tiles, Recharts study-time area chart, and overall progress ring
- `/courses` – Filterable course catalog with instant search, category pills, level filters, and pagination
- `/courses/:courseId` – Course overview, syllabus breakdown, prerequisite dependencies, language switcher, and enrollment CTA
- `/courses/:courseId/lessons/:lessonId` – Interactive video player, captions/transcript toggle, language selector, download resources, and threaded discussion forum with instructor-verified badges
- `/learning-paths` & `/learning-paths/:pathId` – Sequential skill tracks with unlocked/locked milestone course nodes
- `/my-courses` & `/my-paths` – Quick access to active student enrollments
- `/courses/:courseId/assignments` & `.../:assignmentId` – Project submissions, AI evaluation breakdown, plagiarism risk indicators, and rubric scores
- `/peer-reviews` & `/peer-reviews/:reviewId` – Collaborative peer code review with line-by-line comment threads and scoring
- `/certificates` – Earned credentials with expiration countdown, renewal actions, and shareable verification links

### 3. Instructor Experience
- `/instructor/dashboard` – Executive metrics (total revenue, active students, enrollment rates) and course performance table
- `/instructor/courses` – Course management hub with publication badges, "Create Course" action, and direct analytics links
- `/instructor/courses/new` & `/instructor/courses/:courseId/builder` – Full Course Builder with 3 tabs:
  - **Course Information**: Metadata, pricing, skill level, and publish toggle
  - **Curriculum**: Sequenced video lesson management with add/delete/visibility toggles
  - **Versions & Diff**: Immutable version snapshots (v1.0.0, etc.) and side-by-side visual diff comparison
- `/instructor/courses/:courseId/analytics` – In-depth course telemetry: student completion funnel, drop-off bar charts, 30-day enrollment velocity, and student roster table
- `/instructor/assignments` – Course assignment management hub with assignment creation modal
- `/instructor/assignments/:assignmentId/submissions` – Student submission roster with plagiarism risk indicators and AI grade suggestions
- `/instructor/submissions/:submissionId/review` – Code review portal with 1-click **"Approve AI Grade"**, manual grade override, and on-demand plagiarism/AI rescanning

### 4. Organization Administrator Experience
- `/org-admin` – Multi-tenant organization dashboard with seat allocation bars and subscription tiers
- `/org-admin/organizations/:id` – Organization workspace with 4 tabs:
  - **Overview**: High-level telemetry
  - **Members**: Role directory and management
  - **Analytics**: Course utilization and seat engagement charts
  - **Bulk Enroll**: Interactive CSV upload and email list validator with preview before enrollment

### 5. Guardian Experience
- `/guardian` – Read-only guardian portal listing linked students
- `/guardian/students/:studentId` – Detailed student progress card: study hours (last 7 days + all time), active course progress bars, and verified credentials

## Design System & Theme

- **Warm earthy palette**: Primary Dark (`#4E3B2E`), Primary (`#7A5C45`), Primary Light (`#9A7B58`), Tan accent (`#D4B08C`), Cream background (`#FDF8EE`), and Espresso dark mode (`#1E1612`).
- **Typography & Scale**: Inter font family, 4/8px spacing grid, `rounded-xl` and `rounded-2xl` borders, soft warm shadow depth.
- **Accessibility (WCAG 2.1 AA)**: Prominent keyboard focus rings, semantic landmark tags, screen-reader skip links, and `prefers-reduced-motion` animation dampening.
- **Persistent Theme**: Light / dark mode toggle persisted in `localStorage` with automatic system preference detection.
