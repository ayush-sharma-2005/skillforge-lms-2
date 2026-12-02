import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage'
import { LoginPage } from '@/features/auth/LoginPage'
import { RegisterPage } from '@/features/auth/RegisterPage'
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage'
import { VerifyEmailPage } from '@/features/auth/VerifyEmailPage'
import { LandingPage } from '@/features/home/LandingPage'
import { NotFoundPage } from '@/features/home/NotFoundPage'
import { RoleHome } from '@/features/home/RoleHome'
import { Skeleton } from '@/components/ui/Feedback'
import { ProtectedRoute, SessionGate } from '@/routes/ProtectedRoute'

// Pages load on demand so the initial bundle stays light.
const CatalogPage = lazy(() => import('@/features/courses/CatalogPage').then((m) => ({ default: m.CatalogPage })))
const CourseDetailPage = lazy(() => import('@/features/courses/CourseDetailPage').then((m) => ({ default: m.CourseDetailPage })))
const LessonPage = lazy(() => import('@/features/lessons/LessonPage').then((m) => ({ default: m.LessonPage })))
const MyCoursesPage = lazy(() => import('@/features/student/MyCoursesPage').then((m) => ({ default: m.MyCoursesPage })))
const PathsPage = lazy(() => import('@/features/learningPaths/PathsPage').then((m) => ({ default: m.PathsPage })))
const PathDetailPage = lazy(() => import('@/features/learningPaths/PathDetailPage').then((m) => ({ default: m.PathDetailPage })))
const MyPathsPage = lazy(() => import('@/features/learningPaths/MyPathsPage').then((m) => ({ default: m.MyPathsPage })))

// Assignments & Peer Reviews
const AssignmentsPage = lazy(() => import('@/features/assignments/AssignmentsPage').then((m) => ({ default: m.AssignmentsPage })))
const AssignmentDetailPage = lazy(() => import('@/features/assignments/AssignmentDetailPage').then((m) => ({ default: m.AssignmentDetailPage })))
const PeerReviewPage = lazy(() => import('@/features/peerReview/PeerReviewPage').then((m) => ({ default: m.PeerReviewPage })))
const PeerReviewDetailPage = lazy(() => import('@/features/peerReview/PeerReviewDetailPage').then((m) => ({ default: m.PeerReviewDetailPage })))

// Certificates
const CertificatesPage = lazy(() => import('@/features/certificates/CertificatesPage').then((m) => ({ default: m.CertificatesPage })))
const VerifyCertificatePage = lazy(() => import('@/features/certificates/VerifyCertificatePage').then((m) => ({ default: m.VerifyCertificatePage })))

// Notifications
const NotificationsPage = lazy(() => import('@/features/notifications/NotificationsPage').then((m) => ({ default: m.NotificationsPage })))

// Wishlist
const WishlistPage = lazy(() => import('@/features/wishlist/WishlistPage').then((m) => ({ default: m.WishlistPage })))

// Profile & Account Settings
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage').then((m) => ({ default: m.ProfilePage })))

// Instructor
const InstructorDashboardPage = lazy(() => import('@/features/instructor/InstructorDashboardPage').then((m) => ({ default: m.InstructorDashboardPage })))
const InstructorCoursesPage = lazy(() => import('@/features/instructor/InstructorCoursesPage').then((m) => ({ default: m.InstructorCoursesPage })))
const CourseAnalyticsPage = lazy(() => import('@/features/instructor/CourseAnalyticsPage').then((m) => ({ default: m.CourseAnalyticsPage })))
const CourseBuilderPage = lazy(() => import('@/features/instructor/CourseBuilderPage').then((m) => ({ default: m.CourseBuilderPage })))
const InstructorAssignmentsPage = lazy(() => import('@/features/instructor/InstructorAssignmentsPage').then((m) => ({ default: m.InstructorAssignmentsPage })))
const AssignmentSubmissionsPage = lazy(() => import('@/features/instructor/AssignmentSubmissionsPage').then((m) => ({ default: m.AssignmentSubmissionsPage })))
const SubmissionReviewDetailPage = lazy(() => import('@/features/instructor/SubmissionReviewDetailPage').then((m) => ({ default: m.SubmissionReviewDetailPage })))

const ContentToolsPage = lazy(() => import('@/features/instructor/ContentToolsPage').then((m) => ({ default: m.ContentToolsPage })))
const PeerReviewSetupPage = lazy(() => import('@/features/instructor/PeerReviewSetupPage').then((m) => ({ default: m.PeerReviewSetupPage })))
const ModerationPage = lazy(() => import('@/features/instructor/ModerationPage').then((m) => ({ default: m.ModerationPage })))
const InstructorPathsPage = lazy(() => import('@/features/instructor/InstructorPathsPage').then((m) => ({ default: m.InstructorPathsPage })))

// Admin
const AdminDashboardPage = lazy(() => import('@/features/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })))
const AdminUsersPage = lazy(() => import('@/features/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage })))
const AdminCoursesPage = lazy(() => import('@/features/admin/AdminCoursesPage').then((m) => ({ default: m.AdminCoursesPage })))

// Org Admin
const OrgDashboardPage = lazy(() => import('@/features/orgAdmin/OrgDashboardPage').then((m) => ({ default: m.OrgDashboardPage })))
const OrgDetailPage = lazy(() => import('@/features/orgAdmin/OrgDetailPage').then((m) => ({ default: m.OrgDetailPage })))

// Guardian invite flow
const MyGuardiansPage = lazy(() => import('@/features/guardian/MyGuardiansPage').then((m) => ({ default: m.MyGuardiansPage })))
const GuardianAccessPage = lazy(() => import('@/features/guardian/GuardianAccessPage').then((m) => ({ default: m.GuardianAccessPage })))
const AcceptInvitePage = lazy(() => import('@/features/guardian/AcceptInvitePage').then((m) => ({ default: m.AcceptInvitePage })))

// Guardian
const GuardianDashboardPage = lazy(() => import('@/features/guardian/GuardianDashboardPage').then((m) => ({ default: m.GuardianDashboardPage })))
const StudentProgressPage = lazy(() => import('@/features/guardian/StudentProgressPage').then((m) => ({ default: m.StudentProgressPage })))

function PageFallback() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading page">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<LandingPage />} />
      <Route
        path="/login"
        element={
          <SessionGate>
            <LoginPage />
          </SessionGate>
        }
      />
      <Route
        path="/register"
        element={
          <SessionGate>
            <RegisterPage />
          </SessionGate>
        }
      />
      {/* Parents/guardians: email + invite code, no student account needed */}
      <Route
        path="/guardian/access"
        element={
          <SessionGate>
            <Suspense fallback={<PageFallback />}>
              <GuardianAccessPage />
            </Suspense>
          </SessionGate>
        }
      />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route
        path="/verify/:verificationId"
        element={
          <Suspense fallback={<PageFallback />}>
            <VerifyCertificatePage />
          </Suspense>
        }
      />

      {/* Signed-in / Protected routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<RoleHome />} />
          <Route
            path="/my-courses"
            element={
              <Suspense fallback={<PageFallback />}>
                <MyCoursesPage />
              </Suspense>
            }
          />
          <Route
            path="/notifications"
            element={
              <Suspense fallback={<PageFallback />}>
                <NotificationsPage />
              </Suspense>
            }
          />
          <Route
            path="/wishlist"
            element={
              <Suspense fallback={<PageFallback />}>
                <WishlistPage />
              </Suspense>
            }
          />
          <Route
            path="/profile"
            element={
              <Suspense fallback={<PageFallback />}>
                <ProfilePage />
              </Suspense>
            }
          />
          <Route
            path="/courses"
            element={
              <Suspense fallback={<PageFallback />}>
                <CatalogPage />
              </Suspense>
            }
          />
          <Route
            path="/courses/:courseId"
            element={
              <Suspense fallback={<PageFallback />}>
                <CourseDetailPage />
              </Suspense>
            }
          />
          <Route
            path="/courses/:courseId/lessons/:lessonId"
            element={
              <Suspense fallback={<PageFallback />}>
                <LessonPage />
              </Suspense>
            }
          />
          <Route
            path="/courses/:courseId/assignments"
            element={
              <Suspense fallback={<PageFallback />}>
                <AssignmentsPage />
              </Suspense>
            }
          />
          <Route
            path="/courses/:courseId/assignments/:assignmentId"
            element={
              <Suspense fallback={<PageFallback />}>
                <AssignmentDetailPage />
              </Suspense>
            }
          />
          <Route
            path="/learning-paths"
            element={
              <Suspense fallback={<PageFallback />}>
                <PathsPage />
              </Suspense>
            }
          />
          <Route
            path="/learning-paths/:pathId"
            element={
              <Suspense fallback={<PageFallback />}>
                <PathDetailPage />
              </Suspense>
            }
          />
          <Route
            path="/my-paths"
            element={
              <Suspense fallback={<PageFallback />}>
                <MyPathsPage />
              </Suspense>
            }
          />
          <Route
            path="/peer-reviews"
            element={
              <Suspense fallback={<PageFallback />}>
                <PeerReviewPage />
              </Suspense>
            }
          />
          <Route
            path="/peer-reviews/:reviewId"
            element={
              <Suspense fallback={<PageFallback />}>
                <PeerReviewDetailPage />
              </Suspense>
            }
          />
          <Route
            path="/certificates"
            element={
              <Suspense fallback={<PageFallback />}>
                <CertificatesPage />
              </Suspense>
            }
          />

          {/* Instructor routes (instructor + admin only) */}
          <Route element={<ProtectedRoute roles={['instructor', 'admin']} />}>
            <Route
              path="/instructor/dashboard"
              element={
                <Suspense fallback={<PageFallback />}>
                  <InstructorDashboardPage />
                </Suspense>
              }
            />
            <Route
              path="/instructor/courses"
              element={
                <Suspense fallback={<PageFallback />}>
                  <InstructorCoursesPage />
                </Suspense>
              }
            />
            <Route
              path="/instructor/courses/:courseId/analytics"
              element={
                <Suspense fallback={<PageFallback />}>
                  <CourseAnalyticsPage />
                </Suspense>
              }
            />
            <Route
              path="/instructor/courses/new"
              element={
                <Suspense fallback={<PageFallback />}>
                  <CourseBuilderPage />
                </Suspense>
              }
            />
            <Route
              path="/instructor/courses/:courseId/builder"
              element={
                <Suspense fallback={<PageFallback />}>
                  <CourseBuilderPage />
                </Suspense>
              }
            />
            <Route
              path="/instructor/assignments"
              element={
                <Suspense fallback={<PageFallback />}>
                  <InstructorAssignmentsPage />
                </Suspense>
              }
            />
            <Route
              path="/instructor/assignments/:assignmentId/submissions"
              element={
                <Suspense fallback={<PageFallback />}>
                  <AssignmentSubmissionsPage />
                </Suspense>
              }
            />
            <Route
              path="/instructor/submissions/:submissionId/review"
              element={
                <Suspense fallback={<PageFallback />}>
                  <SubmissionReviewDetailPage />
                </Suspense>
              }
            />
            <Route
              path="/instructor/content"
              element={
                <Suspense fallback={<PageFallback />}>
                  <ContentToolsPage />
                </Suspense>
              }
            />
            <Route
              path="/instructor/peer-reviews"
              element={
                <Suspense fallback={<PageFallback />}>
                  <PeerReviewSetupPage />
                </Suspense>
              }
            />
            <Route
              path="/instructor/moderation"
              element={
                <Suspense fallback={<PageFallback />}>
                  <ModerationPage />
                </Suspense>
              }
            />
            <Route
              path="/instructor/learning-paths"
              element={
                <Suspense fallback={<PageFallback />}>
                  <InstructorPathsPage />
                </Suspense>
              }
            />
          </Route>

          {/* Admin routes (admin only) */}
          <Route element={<ProtectedRoute roles={['admin']} />}>
            <Route path="/admin" element={<Suspense fallback={<PageFallback />}><AdminDashboardPage /></Suspense>} />
            <Route path="/admin/users" element={<Suspense fallback={<PageFallback />}><AdminUsersPage /></Suspense>} />
            <Route path="/admin/courses" element={<Suspense fallback={<PageFallback />}><AdminCoursesPage /></Suspense>} />
          </Route>{/* Org Admin routes (org_admin + admin only) */}
          <Route element={<ProtectedRoute roles={['org_admin', 'admin']} />}>
            <Route
              path="/org-admin"
              element={
                <Suspense fallback={<PageFallback />}>
                  <OrgDashboardPage />
                </Suspense>
              }
            />
            <Route
              path="/org-admin/organizations/:id"
              element={
                <Suspense fallback={<PageFallback />}>
                  <OrgDetailPage />
                </Suspense>
              }
            />
          </Route>

          {/* Guardian routes */}
          <Route path="/guardians" element={<Suspense fallback={<PageFallback />}><MyGuardiansPage /></Suspense>} />
          <Route path="/guardian/accept/:inviteToken" element={<Suspense fallback={<PageFallback />}><AcceptInvitePage /></Suspense>} />
          <Route
            path="/guardian"
            element={
              <Suspense fallback={<PageFallback />}>
                <GuardianDashboardPage />
              </Suspense>
            }
          />
          <Route
            path="/guardian/students/:studentId"
            element={
              <Suspense fallback={<PageFallback />}>
                <StudentProgressPage />
              </Suspense>
            }
          />
        </Route>
      </Route>

      {/* 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}