import { lazy, Suspense } from 'react'
import { Skeleton } from '@/components/ui/Feedback'
import { useAuth } from '@/context/AuthContext'

const StudentDashboardPage = lazy(() =>
  import('@/features/student/DashboardPage').then((m) => ({ default: m.StudentDashboardPage })),
)

const InstructorDashboardPage = lazy(() =>
  import('@/features/instructor/InstructorDashboardPage').then((m) => ({ default: m.InstructorDashboardPage })),
)

const OrgDashboardPage = lazy(() =>
  import('@/features/orgAdmin/OrgDashboardPage').then((m) => ({ default: m.OrgDashboardPage })),
)

const GuardianDashboardPage = lazy(() =>
  import('@/features/guardian/GuardianDashboardPage').then((m) => ({ default: m.GuardianDashboardPage })),
)

function PageSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-10 w-72" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
    </div>
  )
}

/** /dashboard renders the appropriate dashboard view based on the user's role. */
export function RoleHome() {
  const { user } = useAuth()
  if (!user) return null

  if (user.role === 'student') {
    return (
      <Suspense fallback={<PageSkeleton />}>
        <StudentDashboardPage />
      </Suspense>
    )
  }

  if (user.role === 'instructor' || user.role === 'admin') {
    return (
      <Suspense fallback={<PageSkeleton />}>
        <InstructorDashboardPage />
      </Suspense>
    )
  }

  if (user.role === 'org_admin') {
    return (
      <Suspense fallback={<PageSkeleton />}>
        <OrgDashboardPage />
      </Suspense>
    )
  }

  // Guardian fallback
  return (
    <Suspense fallback={<PageSkeleton />}>
      <GuardianDashboardPage />
    </Suspense>
  )
}
