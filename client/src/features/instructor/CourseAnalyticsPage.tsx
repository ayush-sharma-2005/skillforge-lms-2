import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ArrowLeft, Users, TrendingDown, TrendingUp, CheckCircle2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { EmptyState, ErrorState, Progress, Skeleton } from '@/components/ui/Feedback'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { getErrorMessage } from '@/lib/api'
import { formatDate, formatRelative } from '@/lib/format'
import { fetchCourseAnalytics, fetchCourseStudents } from './api'
import type { CourseStudent, LessonStat } from './types'

function useAnalytics(courseId: string) {
  return useQuery({
    queryKey: ['instructor', 'analytics', 'course', courseId],
    queryFn: () => fetchCourseAnalytics(courseId),
    enabled: !!courseId,
  })
}

function useStudents(courseId: string) {
  return useQuery({
    queryKey: ['instructor', 'courses', courseId, 'students'],
    queryFn: () => fetchCourseStudents(courseId),
    enabled: !!courseId,
  })
}

interface StatCardProps {
  label: string
  value: string | number
  icon: ReactNode
  tone?: 'default' | 'success' | 'danger'
}

function StatCard({ label, value, icon, tone = 'default' }: StatCardProps) {
  const valueClass =
    tone === 'success'
      ? 'text-success'
      : tone === 'danger'
        ? 'text-danger'
        : 'text-foreground'

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted">{label}</p>
        <span
          className="flex size-10 items-center justify-center rounded-xl bg-tan/25 text-primary"
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
      <p className={`mt-3 text-3xl font-bold tracking-tight ${valueClass}`}>{value}</p>
    </Card>
  )
}

function AnalyticsSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading course analytics">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-2xl" />
      <Skeleton className="h-72 rounded-2xl" />
      <div className="space-y-3">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-16 rounded-2xl" />
        ))}
      </div>
    </div>
  )
}

function LessonBarChart({ lessons }: { lessons: LessonStat[] }) {
  const sorted = [...lessons].sort((a, b) => a.order - b.order)
  const data = sorted.map((l) => ({
    name: l.title.length > 20 ? `${l.title.slice(0, 18)}…` : l.title,
    rate: Math.round(l.completionRate),
  }))

  if (data.length === 0) {
    return (
      <EmptyState
        icon={<CheckCircle2 className="size-7" />}
        title="No lesson data yet"
        description="Lesson completion rates will appear here once students start progressing."
      />
    )
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="name"
          tick={{ fill: 'var(--muted)', fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          interval={0}
          angle={-25}
          textAnchor="end"
          height={52}
        />
        <YAxis
          tick={{ fill: 'var(--muted)', fontSize: 12 }}
          tickLine={false}
          axisLine={false}
          domain={[0, 100]}
          unit="%"
        />
        <Tooltip
          cursor={{ fill: 'var(--surface-muted)' }}
          formatter={(value) => [`${Number(value)}%`, 'Completion']}
          contentStyle={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            color: 'var(--foreground)',
          }}
        />
        <Bar dataKey="rate" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={40} />
      </BarChart>
    </ResponsiveContainer>
  )
}

function StudentRow({ student }: { student: CourseStudent }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-soft sm:flex-row sm:items-center">
      {/* Avatar */}
      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-tan/25 font-semibold text-primary-dark">
        {student.name.charAt(0).toUpperCase()}
      </div>

      {/* Name / email */}
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-foreground">{student.name}</p>
        <p className="truncate text-sm text-muted">{student.email}</p>
      </div>

      {/* Progress */}
      <div className="min-w-[120px] sm:w-32">
        <div className="mb-1 flex items-center justify-between text-xs">
          <span className="text-muted">Progress</span>
          <span className="font-medium text-foreground">{student.progress.toFixed(0)}%</span>
        </div>
        <Progress value={student.progress} label={`${student.name} progress`} />
      </div>

      {/* Dates */}
      <div className="flex shrink-0 flex-col text-right text-sm">
        <span className="text-foreground">Enrolled {formatDate(student.enrolledAt)}</span>
        <span className="text-muted">
          Active {student.lastActiveAt ? formatRelative(student.lastActiveAt) : 'Never'}
        </span>
      </div>
    </div>
  )
}

export function CourseAnalyticsPage() {
  const { courseId = '' } = useParams<{ courseId: string }>()

  const analyticsQuery = useAnalytics(courseId)
  const studentsQuery = useStudents(courseId)

  const { data, isPending, isError, error, refetch } = analyticsQuery
  const students = studentsQuery.data?.students ?? []

  const trendData = (data?.enrollmentTrend ?? []).map((p) => ({
    date: p.date,
    count: p.count,
  }))

  return (
    <div className="space-y-8">
      {/* Back link + title */}
      <div>
        <Link
          to="/instructor/dashboard"
          className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to dashboard
        </Link>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          {data?.title ?? 'Course Analytics'}
        </h1>
        <p className="mt-1 text-muted">Detailed metrics for this course.</p>
      </div>

      {isPending ? (
        <AnalyticsSkeleton />
      ) : isError ? (
        <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />
      ) : (
        <>
          {/* Stat cards */}
          <section aria-label="Course statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Enrollments"
              value={data.totalEnrollments}
              icon={<Users className="size-5" />}
            />
            <StatCard
              label="Active Students"
              value={data.activeStudents}
              icon={<TrendingUp className="size-5" />}
            />
            <StatCard
              label="Completion Rate"
              value={`${data.completionRate.toFixed(1)}%`}
              icon={<CheckCircle2 className="size-5" />}
              tone="success"
            />
            <StatCard
              label="Drop-off Rate"
              value={`${data.dropOffRate.toFixed(1)}%`}
              icon={<TrendingDown className="size-5" />}
              tone="danger"
            />
          </section>

          {/* Lesson completion bar chart */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Lesson Completion Rates</CardTitle>
                <p className="mt-1 text-sm text-muted">Percentage of students who completed each lesson</p>
              </div>
            </CardHeader>
            <CardContent>
              <div
                role="img"
                aria-label="Bar chart showing completion rate per lesson"
              >
                <LessonBarChart lessons={data.lessonStats} />
              </div>
            </CardContent>
          </Card>

          {/* Enrollment trend line chart */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Enrollment Trend</CardTitle>
                <p className="mt-1 text-sm text-muted">New enrollments over the last 30 days</p>
              </div>
            </CardHeader>
            <CardContent>
              {trendData.length === 0 ? (
                <div className="flex h-48 items-center justify-center rounded-xl bg-surface-muted">
                  <p className="text-sm text-muted">No enrollment trend data yet.</p>
                </div>
              ) : (
                <div role="img" aria-label="Line chart of enrollment trend">
                  <ResponsiveContainer width="100%" height={260}>
                    <LineChart data={trendData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                      <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="date"
                        tick={{ fill: 'var(--muted)', fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                        interval="preserveStartEnd"
                        minTickGap={24}
                      />
                      <YAxis
                        tick={{ fill: 'var(--muted)', fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                        allowDecimals={false}
                      />
                      <Tooltip
                        cursor={{ stroke: 'var(--border-strong)' }}
                        formatter={(value) => [`${Number(value)}`, 'Enrollments']}
                        contentStyle={{
                          background: 'var(--surface)',
                          border: '1px solid var(--border)',
                          borderRadius: 12,
                          color: 'var(--foreground)',
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="count"
                        stroke="var(--primary)"
                        strokeWidth={2.5}
                        dot={false}
                        activeDot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Student list */}
          <section aria-labelledby="students-heading" className="space-y-4">
            <h2
              id="students-heading"
              className="flex items-center gap-2 text-xl font-semibold tracking-tight text-foreground"
            >
              <Users className="size-5 text-primary" aria-hidden="true" />
              Enrolled Students
            </h2>

            {studentsQuery.isPending ? (
              <div className="space-y-3" aria-busy="true" aria-label="Loading students">
                {Array.from({ length: 5 }, (_, i) => (
                  <Skeleton key={i} className="h-20 rounded-2xl" />
                ))}
              </div>
            ) : studentsQuery.isError ? (
              <ErrorState
                message={getErrorMessage(studentsQuery.error)}
                onRetry={() => void studentsQuery.refetch()}
              />
            ) : students.length === 0 ? (
              <EmptyState
                icon={<Users className="size-7" />}
                title="No students yet"
                description="Students who enroll in this course will appear here."
              />
            ) : (
              <div className="space-y-3">
                {students.map((student) => (
                  <StudentRow key={student.userId} student={student} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
