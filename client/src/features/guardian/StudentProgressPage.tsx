import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Award, Clock, BookOpen } from 'lucide-react'
import { fetchStudentProgress } from '../orgAdmin/api'
import { getErrorMessage } from '@/lib/api'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge, EmptyState, ErrorState, Progress, Skeleton } from '@/components/ui/Feedback'
import { formatRelative, formatHours } from '@/lib/format'

function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

// ── Loading skeleton ──────────────────────────────────────────────────────────

function PageSkeleton() {
  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-5 w-48" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i}><CardContent><Skeleton className="h-28 w-full" /></CardContent></Card>
        ))}
      </div>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export function StudentProgressPage() {
  const { studentId = '' } = useParams<{ studentId: string }>()

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['student-progress', studentId],
    queryFn: () => fetchStudentProgress(studentId),
    enabled: Boolean(studentId),
  })

  if (isLoading) return <PageSkeleton />

  if (isError) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />
      </div>
    )
  }

  if (!data) return null

  const { student, courses, learningTime, certificates } = data

  return (
    <div className="space-y-8 p-4 sm:p-6 lg:p-8">
      {/* Back link */}
      <Link
        to="/guardian"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground transition-colors"
      >
        <ArrowLeft className="size-4" />
        My Students
      </Link>

      {/* Student header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">{student.name}</h1>
        <p className="mt-1 text-sm text-muted">{student.email}</p>
      </div>

      {/* Learning time summary */}
      <section aria-labelledby="time-heading">
        <h2 id="time-heading" className="mb-3 text-lg font-semibold text-foreground flex items-center gap-2">
          <Clock className="size-5 text-primary" />
          Learning Time
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardContent className="flex items-center gap-4">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-tan/25 text-primary">
                <Clock className="size-5" />
              </div>
              <div>
                <p className="text-xs text-muted">Total hours</p>
                <p className="text-xl font-bold text-foreground">{formatHours(learningTime.totalHours)}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-tan/25 text-primary">
                <Clock className="size-5" />
              </div>
              <div>
                <p className="text-xs text-muted">Past 7 days</p>
                <p className="text-xl font-bold text-foreground">{formatHours(learningTime.past7DaysHours)}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Courses section */}
      <section aria-labelledby="courses-heading">
        <h2 id="courses-heading" className="mb-3 text-lg font-semibold text-foreground flex items-center gap-2">
          <BookOpen className="size-5 text-primary" />
          Enrolled Courses
        </h2>

        {courses.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="size-7" />}
            title="No courses enrolled"
            description="This student has not enrolled in any courses yet."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => (
              <Card key={c.courseId}>
                {c.thumbnail && (
                  <img
                    src={c.thumbnail}
                    alt={c.title}
                    className="h-32 w-full rounded-t-2xl object-cover"
                  />
                )}
                <CardContent className="space-y-3">
                  <p className="font-semibold text-foreground line-clamp-2">{c.title}</p>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-muted">
                      <span>Progress</span>
                      <span>{c.progress.completedLessons}/{c.progress.totalLessons} lessons</span>
                    </div>
                    <Progress value={c.progress.percentage} label={`${c.title} progress: ${c.progress.percentage}%`} />
                    <p className="text-right text-xs text-muted">{c.progress.percentage}%</p>
                  </div>
                  <p className="text-xs text-muted">
                    Last accessed: <span className="text-foreground">{formatRelative(c.lastAccessedAt)}</span>
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Certificates section */}
      <section aria-labelledby="certs-heading">
        <h2 id="certs-heading" className="mb-3 text-lg font-semibold text-foreground flex items-center gap-2">
          <Award className="size-5 text-primary" />
          Certificates
        </h2>

        {certificates.length === 0 ? (
          <EmptyState
            icon={<Award className="size-7" />}
            title="No certificates yet"
            description="Certificates appear after completing a course."
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-surface-muted text-muted">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Course</th>
                  <th className="px-4 py-3 text-left font-semibold">Issued</th>
                  <th className="px-4 py-3 text-left font-semibold">Expires</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {certificates.map((cert) => (
                  <tr key={cert._id} className="bg-surface hover:bg-surface-muted transition-colors">
                    <td className="px-4 py-3 font-medium text-foreground">{cert.courseTitle}</td>
                    <td className="px-4 py-3 text-muted">{formatDate(cert.issuedAt)}</td>
                    <td className="px-4 py-3 text-muted">
                      {cert.expiresAt ? formatDate(cert.expiresAt) : (
                        <Badge tone="success">No expiry</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
