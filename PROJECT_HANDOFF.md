# SkillForge LMS: Project Handoff

(Paste the original handoff text above this line.)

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
