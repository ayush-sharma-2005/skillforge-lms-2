import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { BookOpen, GraduationCap, Library, Users } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { getErrorMessage } from '@/lib/api'
import { fetchAdminStats } from './api'

function StatCard({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <Card>
      <CardContent>
        <p className="text-sm font-medium text-muted">{label}</p>
        <p className="mt-1 text-3xl font-bold tracking-tight text-foreground">{value.toLocaleString()}</p>
        {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      </CardContent>
    </Card>
  )
}

export function AdminDashboardPage() {
  const query = useQuery({ queryKey: ['admin', 'stats'], queryFn: fetchAdminStats })

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Admin overview</h1>
        <p className="mt-1 text-muted">Platform numbers at a glance. Use the shortcuts to manage people and courses.</p>
      </div>

      {query.isPending && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
      )}

      {query.isError && <ErrorState message={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />}

      {query.data && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Users"
            value={query.data.users.total}
            hint={`${query.data.users.students} students, ${query.data.users.instructors} instructors`}
          />
          <StatCard
            label="Courses"
            value={query.data.courses.total}
            hint={`${query.data.courses.published} published, ${query.data.courses.unpublished} unpublished`}
          />
          <StatCard label="Enrollments" value={query.data.totalEnrollments} />
          <StatCard label="Waiting for approval" value={query.data.courses.unpublished} hint="Unpublished courses" />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Link to="/admin/users" className="group block rounded-2xl focus-visible:outline-offset-4">
          <Card className="h-full transition-colors group-hover:border-border-strong">
            <CardContent className="flex items-center gap-4">
              <span className="flex size-12 items-center justify-center rounded-xl bg-tan/25 text-primary" aria-hidden="true">
                <Users className="size-6" />
              </span>
              <span>
                <span className="block text-lg font-semibold text-foreground">Manage users</span>
                <span className="block text-sm text-muted">Search people, activate or deactivate accounts</span>
              </span>
            </CardContent>
          </Card>
        </Link>
        <Link to="/admin/courses" className="group block rounded-2xl focus-visible:outline-offset-4">
          <Card className="h-full transition-colors group-hover:border-border-strong">
            <CardContent className="flex items-center gap-4">
              <span className="flex size-12 items-center justify-center rounded-xl bg-tan/25 text-primary" aria-hidden="true">
                <Library className="size-6" />
              </span>
              <span>
                <span className="block text-lg font-semibold text-foreground">Manage courses</span>
                <span className="block text-sm text-muted">Approve, unpublish or delete courses</span>
              </span>
            </CardContent>
          </Card>
        </Link>
      </div>

      <p className="flex items-center gap-2 text-sm text-muted">
        <GraduationCap className="size-4" aria-hidden="true" />
        <BookOpen className="size-4" aria-hidden="true" />
        Instructor tools live under Instructor Hub in the sidebar.
      </p>
    </div>
  )
}