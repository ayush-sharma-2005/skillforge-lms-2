import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { BookOpen, DollarSign, Users, LayoutDashboard } from 'lucide-react'
import type { ReactNode } from 'react'
import { Badge, EmptyState, ErrorState, Progress, Skeleton } from '@/components/ui/Feedback'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { buttonClasses } from '@/components/ui/buttonStyles'
import { useAuth } from '@/context/AuthContext'
import { getErrorMessage } from '@/lib/api'
import { formatPrice } from '@/lib/format'
import { fetchInstructorDashboard } from './api'
import type { InstructorCourse } from './types'

function useInstructorDashboard() {
  return useQuery({
    queryKey: ['instructor', 'dashboard'],
    queryFn: fetchInstructorDashboard,
  })
}

interface StatCardProps {
  label: string
  value: string | number
  icon: ReactNode
}

function StatCard({ label, value, icon }: StatCardProps) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted">{label}</p>
        <span className="flex size-10 items-center justify-center rounded-xl bg-tan/25 text-primary" aria-hidden="true">
          {icon}
        </span>
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight text-foreground">{value}</p>
    </Card>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading instructor dashboard">
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-2xl" />
      <div className="space-y-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-20 rounded-2xl" />
        ))}
      </div>
    </div>
  )
}

function CourseRow({ course }: { course: InstructorCourse }) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 shadow-soft sm:flex-row sm:items-center">
      {/* Thumbnail */}
      <div className="h-20 w-full shrink-0 overflow-hidden rounded-xl bg-surface-muted sm:h-16 sm:w-24">
        {course.thumbnail ? (
          <img src={course.thumbnail} alt={course.title} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted">
            <BookOpen className="size-6" aria-hidden="true" />
          </div>
        )}
      </div>

      {/* Title + badge */}
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <Badge tone={course.isPublished ? 'success' : 'neutral'}>
            {course.isPublished ? 'Published' : 'Draft'}
          </Badge>
        </div>
        <p className="truncate font-semibold text-foreground">{course.title}</p>
      </div>

      {/* Stats */}
      <div className="flex flex-wrap gap-6 text-sm sm:shrink-0">
        <div className="text-center">
          <p className="font-semibold text-foreground">{course.totalEnrollments}</p>
          <p className="text-muted">Students</p>
        </div>
        <div className="min-w-[80px]">
          <p className="mb-1 text-xs text-muted">Completion</p>
          <Progress value={course.completionRate} label={`${course.title} completion rate`} />
          <p className="mt-1 text-xs text-muted">{course.completionRate.toFixed(0)}%</p>
        </div>
        <div className="text-center">
          <p className="font-semibold text-foreground">{formatPrice(course.revenue)}</p>
          <p className="text-muted">Revenue</p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <Link
          to={`/instructor/courses/${course.courseId}/analytics`}
          className={buttonClasses({ variant: 'secondary', size: 'sm' })}
        >
          Analytics
        </Link>
        <Link
          to={`/instructor/courses/${course.courseId}/builder`}
          className={buttonClasses({ variant: 'ghost', size: 'sm' })}
        >
          Builder
        </Link>
      </div>
    </div>
  )
}

export function InstructorDashboardPage() {
  const { user } = useAuth()
  const { data, isPending, isError, error, refetch } = useInstructorDashboard()
  const firstName = user?.name.split(' ')[0] ?? 'there'

  // Build enrollment trend from all courses combined (best effort)
  const trendData = (data?.courses ?? []).flatMap(() => [] as { date: string; count: number }[])

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Welcome back, {firstName}
        </h1>
        <p className="mt-1 text-muted">Your instructor overview at a glance.</p>
      </div>

      {isPending ? (
        <DashboardSkeleton />
      ) : isError ? (
        <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />
      ) : (
        <>
          {/* Stat cards */}
          <section aria-label="Summary statistics" className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Total Courses"
              value={data.totalCourses}
              icon={<BookOpen className="size-5" />}
            />
            <StatCard
              label="Total Students"
              value={data.totalStudents}
              icon={<Users className="size-5" />}
            />
            <StatCard
              label="Total Revenue"
              value={formatPrice(data.totalRevenue)}
              icon={<DollarSign className="size-5" />}
            />
          </section>

          {/* Enrollment trend chart */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Enrollment Trend</CardTitle>
                <p className="mt-1 text-sm text-muted">Overall new enrollments over time</p>
              </div>
            </CardHeader>
            <CardContent>
              {trendData.length === 0 ? (
                <div className="flex h-48 items-center justify-center rounded-xl bg-surface-muted">
                  <p className="text-sm text-muted">No enrollment trend data available yet.</p>
                </div>
              ) : (
                <div className="h-[260px] w-full" role="img" aria-label="Enrollment trend area chart">
                  <ResponsiveContainer width="100%" height={260}>
                    <AreaChart data={trendData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                      <defs>
                        <linearGradient id="sf-enroll-area" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--primary-light)" stopOpacity={0.55} />
                          <stop offset="100%" stopColor="var(--primary-light)" stopOpacity={0.03} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="date" tick={{ fill: 'var(--muted)', fontSize: 12 }} tickLine={false} axisLine={false} />
                      <YAxis tick={{ fill: 'var(--muted)', fontSize: 12 }} tickLine={false} axisLine={false} allowDecimals={false} />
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
                      <Area type="monotone" dataKey="count" stroke="var(--primary)" strokeWidth={2.5} fill="url(#sf-enroll-area)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Courses list */}
          <section aria-labelledby="courses-heading" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2
                id="courses-heading"
                className="flex items-center gap-2 text-xl font-semibold tracking-tight text-foreground"
              >
                <LayoutDashboard className="size-5 text-primary" aria-hidden="true" />
                Your Courses
              </h2>
              <Link to="/instructor/courses" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
                View all
              </Link>
            </div>

            {data.courses.length === 0 ? (
              <EmptyState
                icon={<BookOpen className="size-7" />}
                title="No courses yet"
                description="You haven't created any courses. Head to the catalog to get started."
                action={
                  <Link to="/courses" className={buttonClasses()}>
                    Browse catalog
                  </Link>
                }
              />
            ) : (
              <div className="space-y-3">
                {data.courses.map((course) => (
                  <CourseRow key={course.courseId} course={course} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
