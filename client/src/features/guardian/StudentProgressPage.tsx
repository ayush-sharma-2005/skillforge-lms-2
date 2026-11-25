import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Award, BookOpen, Clock, Lock } from 'lucide-react'
import { Badge, EmptyState, ErrorState, Progress, Skeleton } from '@/components/ui/Feedback'
import { Card, CardContent } from '@/components/ui/Card'
import { getErrorMessage } from '@/lib/api'
import { formatDate, formatHours, formatRelative } from '@/lib/format'
import { fetchChildProgress } from './api'
import { PERMISSION_OPTIONS } from './helpers'

function PageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-9 w-64" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
    </div>
  )
}

export function StudentProgressPage() {
  const { studentId = '' } = useParams<{ studentId: string }>()

  const query = useQuery({
    queryKey: ['guardian', 'progress', studentId],
    queryFn: () => fetchChildProgress(studentId),
    enabled: Boolean(studentId),
  })

  if (query.isPending) return <PageSkeleton />
  if (query.isError) return <ErrorState message={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />

  const data = query.data
  const hidden = PERMISSION_OPTIONS.filter((o) => !data.permissions[o.key])

  return (
    <div className="space-y-8">
      <Link to="/guardian" className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden="true" />
        My students
      </Link>

      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">{data.student.name}</h1>
        <div className="mt-2 flex items-center gap-2">
          <Badge tone="brand">{data.relationship}</Badge>
        </div>
      </div>

      {hidden.length > 0 && (
        <p className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface-muted px-4 py-3 text-sm text-muted">
          <Lock className="size-4" aria-hidden="true" />
          Not shared by the student:
          {hidden.map((o) => (
            <Badge key={o.key}>{o.label}</Badge>
          ))}
        </p>
      )}

      {data.attendanceTime && (
        <section aria-labelledby="time-heading" className="space-y-3">
          <h2 id="time-heading" className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <Clock className="size-5 text-primary" aria-hidden="true" />
            Study time
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardContent>
                <p className="text-sm text-muted">Total time</p>
                <p className="mt-1 text-2xl font-bold text-foreground">{formatHours(data.attendanceTime.totalHours)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent>
                <p className="text-sm text-muted">Study sessions</p>
                <p className="mt-1 text-2xl font-bold text-foreground">{data.attendanceTime.totalSessions}</p>
              </CardContent>
            </Card>
          </div>
        </section>
      )}

      {data.courses && (
        <section aria-labelledby="courses-heading" className="space-y-3">
          <h2 id="courses-heading" className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <BookOpen className="size-5 text-primary" aria-hidden="true" />
            Enrolled courses
          </h2>

          {data.courses.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="size-7" />}
              title="No courses yet"
              description="This student has not enrolled in any course."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.courses.map((c) => (
                <Card key={c.courseId}>
                  {c.thumbnail && <img src={c.thumbnail} alt="" className="h-32 w-full rounded-t-2xl object-cover" />}
                  <CardContent className="space-y-3">
                    <p className="line-clamp-2 font-semibold text-foreground">{c.title}</p>
                    {c.progress ? (
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs text-muted">
                          <span>Progress</span>
                          <span>
                            {c.progress.completedLessons}/{c.progress.totalLessons} lessons
                          </span>
                        </div>
                        <Progress value={c.progress.percentage} label={`${c.title} progress: ${c.progress.percentage}%`} />
                        <p className="text-right text-xs text-muted">{c.progress.percentage}%</p>
                        <p className="text-xs text-muted">
                          Last active: <span className="text-foreground">{formatRelative(c.progress.lastAccessedAt)}</span>
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-muted">Progress is not shared.</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      )}

      {data.certificates && (
        <section aria-labelledby="certs-heading" className="space-y-3">
          <h2 id="certs-heading" className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <Award className="size-5 text-primary" aria-hidden="true" />
            Certificates
          </h2>

          {data.certificates.length === 0 ? (
            <EmptyState
              icon={<Award className="size-7" />}
              title="No certificates yet"
              description="Certificates appear after a course is completed."
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[560px] text-left text-sm">
                <caption className="sr-only">Certificates</caption>
                <thead className="bg-surface-muted text-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Course</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Issued</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Expires</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.certificates.map((cert) => (
                    <tr key={cert._id} className="bg-surface">
                      <td className="px-4 py-3 font-medium text-foreground">{cert.metadata?.courseTitle ?? 'Course'}</td>
                      <td className="px-4 py-3 text-muted">{formatDate(cert.issuedAt)}</td>
                      <td className="px-4 py-3 text-muted">{cert.expiresAt ? formatDate(cert.expiresAt) : 'No expiry'}</td>
                      <td className="px-4 py-3">
                        <Badge tone={cert.status === 'active' ? 'success' : 'neutral'}>{cert.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  )
}