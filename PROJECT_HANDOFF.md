# SkillForge LMS: Project Handoff

Repo: https://github.com/ayush-sharma-2005/skillforge-lms-2
Stack: MERN + TypeScript. Server: Express 5, MongoDB/Mongoose, Zod, JWT (cookie), bcrypt, Helmet, multer. Client: React 19, Vite 8, Tailwind 4, React Query, react-router 7, react-hook-form + Zod, Recharts, sonner, Vitest.
Roles on the server: student, instructor, admin, org_admin (there is NO guardian role; guardian access is by invitation).

## How to run (Windows, PowerShell)
MongoDB must be running. Create server/.env (see server/.env.example): PORT=5000, CLIENT_URL=http://localhost:5173, MONGODB_URI, JWT_SECRET, JWT_EXPIRES_IN.
Server: cd server; npm install; npm run dev (port 5000). Seed script exists in server/src/scripts/seed.ts.
Client: cd client; npm install; npm run dev (port 5173, proxies /api to :5000).
Checks: npm run typecheck, npm run lint, npm test (in client). Server integration tests live in server/tests/phase1-6 (README says 222 passing).

## Code conventions (follow these)
- Client feature folders: client/src/features/<area>/ with api.ts (fetchers), pages, and local types. Path alias @ = src.
- API helper client/src/lib/api.ts: server replies { success, data, message }; the helper unwraps data. Use api.get/post/patch/del. Errors: ApiError, getErrorMessage(error).
- Data fetching with React Query (useQuery/useMutation, invalidate keys after mutations). Notifications with sonner toast.
- UI kit in client/src/components/ui/ (Button, Card, Field, Select, Checkbox, Tabs, Feedback: Badge/EmptyState/ErrorState/Skeleton/Progress, FilterBar, SearchInput, Pagination). Reuse these, do not add new UI libraries.
- Routes in client/src/App.tsx, pages lazy-loaded. Instructor routes are wrapped in <ProtectedRoute roles={['instructor','admin']}>, org routes in ['org_admin','admin']. Sidebar items per role in components/layout/nav.ts.
- ErrorBoundary wraps the app in main.tsx so a crash shows a message, not a blank page.
- Windows is case-insensitive but TypeScript is not: keep file names exactly as imported (e.g. ModerationPage.tsx).
- Always run typecheck + lint + tests before finishing a change.

## What is DONE
Backend (essentially complete, 22 API modules under /api/*): Auth, users, courses, lessons, enrollments, progress, reviews, wishlist, admin, students, instructors, learning paths, discussions, learning time, resources/downloads (signed tokens), course versions, assignments (plagiarism + AI grading with Gemini fallback), peer reviews, certificates (public verify), guardians, organizations (multi-tenant, bulk enroll).

Frontend: student. Auth (login/register/forgot/reset), dashboard, catalog, course detail, lesson page (video, discussions, learning-time heartbeat), learning paths (list/detail/my paths), assignments list/detail + submit, peer-review list/detail + comments, certificates + public /verify/:id, dark/light theme.

Frontend: instructor (all planned instructor phases built). Dashboard + My Courses (/dashboard, /instructor/courses), course analytics page, course builder (create/edit/publish course, add/edit/delete/reorder/publish lessons, course versions + diff). Assignments and grading: create assignment, submissions list, submission review (plagiarism check, AI evaluation, grade). Moderation (/instructor/moderation): reported discussion posts: keep/hide/delete/reply. Content Tools (/instructor/content): resources (by file link, toggle download, delete) + accessibility audit + per-lesson transcript, audio description link, captions, drip schedule (date / days after enrollment). Peer Review Setup (/instructor/peer-reviews): round-robin assign, completion stats, review table. Role guards on instructor and org-admin routes.

Frontend: other roles. Org admin dashboard + organization detail (members, analytics, bulk enroll). Guardian dashboard + student progress page.

Quality: Vitest + jsdom + Testing Library set up. AppShell sets browser tab title per page and moves focus to main content on route change.

## Known gotchas / limitations
- Instructor dashboard endpoint /instructors/dashboard returns {summary, courses[]}; the client adapts it in features/instructor/api.ts. Same for course analytics. Completion rate on the dashboard cards is always 0 (endpoint does not send it); revenue is an estimate (price x students); dashboard enrollment-trend chart is empty (no server data).
- GET /lessons/course/:id only returns PUBLISHED lessons, even for the instructor, so draft lessons do not show in Content Tools.
- Audio description link can be replaced but not cleared (server ignores empty values).
- Resources are stored as a URL only; there is no file upload. A multer middleware exists (server/src/middlewares/upload.middleware.ts, documents only, local disk) but no route uses it.
- Videos are a pasted videoUrl only. There is no video upload.
- Lessons are a FLAT ordered list per course (unique index on course+order). There are NO sections/chapters.
- Guardian routes are open to any signed-in user (access is by invitation, not role).

## NEXT: goals to finish the project (priority order)
1. End-to-end test pass (instructor creates + publishes course, student enrolls/learns/submits, instructor reviews/grades/moderates, peer review assign). Fix any server/client shape mismatches found (the usual bug: client expects fields the server does not send).
2. Course sections / chapters. Add a Section model (course, title, order); add section ref on Lesson; endpoints to create/rename/delete/reorder sections and move lessons; group lessons by section in getCourseLessons; update the course builder (collapsible sections) and the student course page + lesson sidebar (grouped, per-section progress). Keep old lessons working under a default section.
3. Video upload. Recommended: Cloudinary signed direct upload. Server endpoint returns a signature; builder lesson form gets a file picker with progress; save returned secure_url as videoUrl and video duration as duration. Do not store videos in MongoDB or on local disk. Needs Cloudinary keys in server/.env.
4. Admin UI (DONE, see update below).
5. Learning path authoring (create/edit paths with ordered courses and prerequisites) for instructor/admin.
6. Lesson translations editor (backend supports POST /lessons/:id/translations) in the course builder.
7. Guardian flow UI: invite a guardian, accept/consent, manage permissions.
8. Student gaps: resource list + offline download (POST /resources/:id/download-token), accessible-context panel (captions/transcript/audio description) on the lesson page, instructor-reply badge polish.
9. Instructor analytics polish: real enrollment trend, completion rate on dashboard cards, discussion metrics (needs small backend additions).
10. Production readiness: env docs, seed data, CORS/cookie settings for deployment, CI running typecheck/lint/tests, README updates, more tests (assignments flow, peer review setup, content tools).

## Suggested prompt to give another AI tool
"You are working on the SkillForge LMS repo (MERN + TypeScript). Read PROJECT_HANDOFF.md first. Follow the code conventions listed there. Implement goal #<N> from the NEXT list. Read the matching server routes/controllers/validation before writing client code so request and response shapes match exactly. Give complete files, add tests, and run typecheck, lint and tests before finishing."
---

## UPDATE: Admin UI done (NEXT goal #4)

### What was added
Client only. No server changes.

New folder `client/src/features/admin/`:
- `types.ts`: AdminStats, AdminUser, AdminCourse, filters, PageInfo
- `api.ts`: fetchAdminStats, fetchAdminUsers, setUserActive, fetchAdminCourses, approveCourse, rejectCourse, deleteAdminCourse
- `AdminDashboardPage.tsx`: /admin (stat cards + shortcuts)
- `AdminUsersPage.tsx`: /admin/users (debounced search, role + status filters, pagination, activate/deactivate)
- `AdminCoursesPage.tsx`: /admin/courses (search, published filter, approve / unpublish / delete)
- `api.test.ts` (5 tests) and `AdminUsersPage.test.tsx` (4 tests)

Edited:
- `client/src/App.tsx`: lazy imports + `<ProtectedRoute roles={['admin']}>` group with /admin, /admin/users, /admin/courses
- `client/src/components/layout/nav.ts`: admin sidebar now has Admin Overview, Manage Users, Manage Courses

Checks: typecheck 0 errors, lint 0 warnings, client tests 16 passing.

### Server endpoints used (all admin-only, /api/admin)
- GET /dashboard returns { users:{total,students,instructors}, courses:{total,published,unpublished}, totalEnrollments }
- GET /users?page&limit&search&role&isActive returns { users[], pagination:{totalUsers,currentPage,totalPages,limit} }
- PATCH /users/:userId/status with { isActive:boolean } (server blocks deactivating yourself)
- GET /courses?page&limit&search&isPublished returns { courses[] (instructor populated name+email), pagination:{totalCourses,currentPage,totalPages,limit} }
- PATCH /courses/:id/approve (= publish), PATCH /courses/:id/reject (= unpublish), DELETE /courses/:id

### Gotchas
- There is NO change-role endpoint on the server, so the UI has no role editing.
- Server role filter only accepts student, instructor, admin. org_admin users show in the list but cannot be filtered.
- Admin course delete only deletes the Course document (lessons, enrollments etc. are not cascaded by the server).
- formatPrice in AdminCoursesPage.tsx uses "$". Change it if another currency is needed.
- Admin course/user list responses use their own pagination field names; api.ts maps them to { total, page, totalPages, limit }.

### Helper scripts
- `scripts/map-server.ps1` writes SERVER_MAP.txt (files + API routes)
- `scripts/map-client.ps1` writes CLIENT_MAP.txt (files + routes + nav)
- Generated *_MAP.txt and *_FILES*.txt / PROJECT_CONTEXT.txt are in .gitignore

### Remaining goals
1 End-to-end test pass, 2 Sections/chapters, 3 Video upload, 5 Learning path authoring, 6 Lesson translations editor, 7 Guardian flow UI, 8 Student gaps, 9 Instructor analytics polish, 10 Production readiness. (4 Admin UI is DONE.)

