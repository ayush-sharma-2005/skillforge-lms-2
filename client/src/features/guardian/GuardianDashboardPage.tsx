import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Users, ChevronRight } from 'lucide-react'
import { fetchGuardianStudents } from '../orgAdmin/api'
import { getErrorMessage } from '@/lib/api'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'

function StudentCardSkeleton() {
  return (
    <Card>
      <CardContent className="space-y-3 py-6">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-4 w-20 rounded-full" />
      </CardContent>
    </Card>
  )
}

export function GuardianDashboardPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['guardian-students'],
    queryFn: fetchGuardianStudents,
  })

  const students = data?.students ?? []

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">My Students</h1>
        <p className="mt-1 text-sm text-muted">Monitor your students' learning progress.</p>
      </div>

      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <StudentCardSkeleton key={i} />)}
        </div>
      )}

      {isError && (
        <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />
      )}

      {!isLoading && !isError && students.length === 0 && (
        <EmptyState
          icon={<Users className="size-7" />}
          title="No students linked to your account"
          description="Contact your administrator to link student accounts."
        />
      )}

      {!isLoading && !isError && students.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {students.map((s) => (
            <Link
              key={s.studentId}
              to={`/guardian/students/${s.studentId}`}
              className="group focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl"
            >
              <Card className="h-full transition-shadow duration-200 group-hover:shadow-md">
                <CardHeader>
                  <div>
                    <CardTitle className="group-hover:text-primary transition-colors">
                      {s.studentName}
                    </CardTitle>
                    <p className="text-sm text-muted mt-0.5">{s.studentEmail}</p>
                  </div>
                  <ChevronRight className="size-5 text-muted group-hover:text-primary transition-colors shrink-0" />
                </CardHeader>
                <CardContent className="pt-3 flex flex-wrap gap-2">
                  {s.permissions.viewProgress && <Badge tone="brand">Progress</Badge>}
                  {s.permissions.viewCertificates && <Badge tone="success">Certificates</Badge>}
                  {s.permissions.viewLearningTime && <Badge tone="neutral">Learning Time</Badge>}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
