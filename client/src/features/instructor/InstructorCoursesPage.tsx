import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BookOpen, PencilLine, Plus } from 'lucide-react'
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { Card, CardContent } from '@/components/ui/Card'
import { buttonClasses } from '@/components/ui/buttonStyles'
import { getErrorMessage } from '@/lib/api'
import { fetchInstructorDashboard } from './api'
import type { InstructorCourse } from './types'

function useInstructorCourses() {
  return useQuery({
    queryKey: ['instructor', 'dashboard'],
    queryFn: fetchInstructorDashboard,
  })
}

function CoursesSkeleton() {
  return (
    <div
      className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
      aria-busy="true"
      aria-label="Loading your courses"
    >
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-56 rounded-2xl" />
      ))}
    </div>
  )
}

function CourseCard({ course }: { course: InstructorCourse }) {
  return (
    <Card className="flex flex-col overflow-hidden">
      {/* Thumbnail */}
      <div className="h-40 w-full overflow-hidden bg-surface-muted">
        {course.thumbnail ? (
          <img
            src={course.thumbnail}
            alt={course.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted">
            <BookOpen className="size-8" aria-hidden="true" />
          </div>
        )}
      </div>

      <CardContent className="flex flex-1 flex-col gap-3">
        {/* Badge + title */}
        <div>
          <Badge tone={course.isPublished ? 'success' : 'neutral'} className="mb-2">
            {course.isPublished ? 'Published' : 'Draft'}
          </Badge>
          <h3 className="line-clamp-2 font-semibold leading-snug text-foreground">
            {course.title}
          </h3>
        </div>

        {/* Enrollment count */}
        <p className="text-sm text-muted">
          <span className="font-medium text-foreground">{course.totalEnrollments}</span>{' '}
          {course.totalEnrollments === 1 ? 'student' : 'students'} enrolled
        </p>

        {/* Actions */}
        <div className="mt-auto flex gap-2">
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
            <PencilLine className="size-4" aria-hidden="true" />
            Course Builder
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}

export function InstructorCoursesPage() {
  const { data, isPending, isError, error, refetch } = useInstructorCourses()

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">My Courses</h1>
          <p className="mt-1 text-muted">Manage, build, and review all your courses.</p>
        </div>

        <Link
          to="/instructor/courses/new"
          className={buttonClasses({ size: 'md' })}
        >
          <Plus className="size-4" /> Create Course
        </Link>
      </div>

      {isPending ? (
        <CoursesSkeleton />
      ) : isError ? (
        <ErrorState
          message={getErrorMessage(error, 'Could not load your courses')}
          onRetry={() => void refetch()}
        />
      ) : data.courses.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="size-8" aria-hidden="true" />}
          title="No courses yet"
          description="You haven't authored any courses yet. Start building your first course syllabus now."
          action={
            <Link
              to="/instructor/courses/new"
              className={buttonClasses()}
            >
              <Plus className="size-4" /> Create First Course
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {data.courses.map((course) => (
            <CourseCard key={course.courseId} course={course} />
          ))}
        </div>
      )}
    </div>
  )
}
