import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Users } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge, EmptyState, ErrorState, Progress, Skeleton } from '@/components/ui/Feedback'
import { Field } from '@/components/ui/Field'
import { Select } from '@/components/ui/Select'
import { getErrorMessage } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { fetchInstructorAssignments, fetchInstructorDashboard } from './api'
import { assignPeerReviews, fetchAssignmentPeerReviews, type PeerReviewStatus } from './peerReviewApi'

const statusTone: Record<PeerReviewStatus, 'success' | 'warning' | 'danger' | 'neutral'> = {
  completed: 'success',
  in_progress: 'warning',
  assigned: 'neutral',
  expired: 'danger',
}

const statusLabel: Record<PeerReviewStatus, string> = {
  completed: 'Completed',
  in_progress: 'In progress',
  assigned: 'Not started',
  expired: 'Expired',
}

export function PeerReviewSetupPage() {
  const queryClient = useQueryClient()
  const [selectedCourse, setSelectedCourse] = useState('')
  const [selectedAssignment, setSelectedAssignment] = useState('')
  const [deadline, setDeadline] = useState('')

  const coursesQuery = useQuery({ queryKey: ['instructor', 'dashboard'], queryFn: fetchInstructorDashboard })
  const courses = coursesQuery.data?.courses ?? []
  const courseId = selectedCourse || courses[0]?.courseId || ''

  const assignmentsQuery = useQuery({
    queryKey: ['peer-setup', 'assignments', courseId],
    enabled: Boolean(courseId),
    queryFn: () => fetchInstructorAssignments(courseId),
  })
  const peerAssignments = (assignmentsQuery.data ?? []).filter((a) => a.isPeerReviewEnabled)
  const assignmentId = peerAssignments.find((a) => a._id === selectedAssignment)?._id ?? peerAssignments[0]?._id ?? ''
  const assignment = peerAssignments.find((a) => a._id === assignmentId)

  const reviewsKey = ['peer-setup', 'reviews', assignmentId]
  const reviewsQuery = useQuery({
    queryKey: reviewsKey,
    enabled: Boolean(assignmentId),
    queryFn: () => fetchAssignmentPeerReviews(assignmentId),
  })

  const assign = useMutation({
    mutationFn: () => assignPeerReviews(assignmentId, deadline ? new Date(deadline).toISOString() : undefined),
    onSuccess: (created) => {
      toast.success(created > 0 ? `Assigned ${created} new peer reviews` : 'Everything was already assigned. No new reviews were needed.')
      void queryClient.invalidateQueries({ queryKey: reviewsKey })
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })

  const data = reviewsQuery.data

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Peer review setup</h1>
        <p className="mt-1 text-muted">Assign students to review each other&apos;s work and track how many reviews are done.</p>
      </div>

      {coursesQuery.isPending && <Skeleton className="h-11 max-w-xl rounded-xl" />}
      {coursesQuery.isError && (
        <ErrorState message={getErrorMessage(coursesQuery.error)} onRetry={() => void coursesQuery.refetch()} />
      )}
      {coursesQuery.data && courses.length === 0 && (
        <EmptyState icon={<Users className="size-7" />} title="No courses yet" description="Create a course and an assignment with peer review turned on." />
      )}

      {courses.length > 0 && (
        <div className="grid max-w-3xl gap-4 sm:grid-cols-2">
          <Select
            label="Course"
            value={courseId}
            onChange={(e) => {
              setSelectedCourse(e.target.value)
              setSelectedAssignment('')
            }}
          >
            {courses.map((c) => (
              <option key={c.courseId} value={c.courseId}>
                {c.title}
              </option>
            ))}
          </Select>
          <Select
            label="Assignment (peer review on)"
            value={assignmentId}
            onChange={(e) => setSelectedAssignment(e.target.value)}
            disabled={peerAssignments.length === 0}
          >
            {peerAssignments.length === 0 && <option value="">No assignments</option>}
            {peerAssignments.map((a) => (
              <option key={a._id} value={a._id}>
                {a.title}
              </option>
            ))}
          </Select>
        </div>
      )}

      {assignmentsQuery.isPending && courseId && <Skeleton className="h-32 rounded-2xl" />}
      {assignmentsQuery.isError && (
        <ErrorState message={getErrorMessage(assignmentsQuery.error)} onRetry={() => void assignmentsQuery.refetch()} />
      )}
      {assignmentsQuery.data && peerAssignments.length === 0 && (
        <EmptyState
          icon={<Users className="size-7" />}
          title="No peer-review assignments"
          description="Turn on peer review when you create an assignment, and it will show up here."
        />
      )}

      {assignment && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>{assignment.title}</CardTitle>
              <p className="mt-1 text-sm text-muted">
                Each submission gets up to {assignment.peerReviewsPerSubmission} reviews. You need at least 2 submissions first.
              </p>
            </div>
          </CardHeader>
          <CardContent className="flex flex-wrap items-end gap-4">
            <div className="w-full max-w-xs">
              <Field
                label="Review deadline (optional)"
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                hint="Leave empty for the default (7 days)"
              />
            </div>
            <Button loading={assign.isPending} onClick={() => assign.mutate()}>
              Assign peer reviews
            </Button>
          </CardContent>
        </Card>
      )}

      {assignmentId && reviewsQuery.isPending && <Skeleton className="h-48 rounded-2xl" />}
      {reviewsQuery.isError && (
        <ErrorState message={getErrorMessage(reviewsQuery.error)} onRetry={() => void reviewsQuery.refetch()} />
      )}

      {data && (
        <>
          <section aria-label="Progress" className="grid gap-4 sm:grid-cols-3">
            <Card className="p-5">
              <p className="text-sm font-medium text-muted">Reviews assigned</p>
              <p className="mt-2 text-3xl font-bold text-foreground">{data.total}</p>
            </Card>
            <Card className="p-5">
              <p className="text-sm font-medium text-muted">Completed</p>
              <p className="mt-2 text-3xl font-bold text-foreground">{data.completed}</p>
            </Card>
            <Card className="p-5">
              <p className="text-sm font-medium text-muted">Completion rate</p>
              <p className="mt-2 text-3xl font-bold text-foreground">{data.completionRate}%</p>
              <div className="mt-3">
                <Progress value={data.completionRate} label="Peer review completion" />
              </div>
            </Card>
          </section>

          {data.reviews.length === 0 ? (
            <EmptyState
              icon={<Users className="size-7" />}
              title="No reviews assigned yet"
              description="Click Assign peer reviews once at least 2 students have submitted."
            />
          ) : (
            <Card className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <caption className="sr-only">Peer reviews for this assignment</caption>
                <thead className="border-b border-border text-muted">
                  <tr>
                    <th scope="col" className="px-6 py-3 font-medium">Reviewer</th>
                    <th scope="col" className="px-4 py-3 font-medium">Reviewing work by</th>
                    <th scope="col" className="px-4 py-3 font-medium">Status</th>
                    <th scope="col" className="px-4 py-3 font-medium">Score</th>
                    <th scope="col" className="px-4 py-3 font-medium">Deadline</th>
                    <th scope="col" className="px-6 py-3 font-medium">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.reviews.map((r) => (
                    <tr key={r._id}>
                      <td className="px-6 py-3">
                        <span className="font-semibold text-foreground">{r.reviewer?.name ?? 'Unknown'}</span>
                      </td>
                      <td className="px-4 py-3">{r.author?.name ?? 'Unknown'}</td>
                      <td className="px-4 py-3">
                        <Badge tone={statusTone[r.status]}>{statusLabel[r.status]}</Badge>
                      </td>
                      <td className="px-4 py-3">{r.score != null ? r.score : '-'}</td>
                      <td className="px-4 py-3 text-muted">{formatDate(r.deadline)}</td>
                      <td className="px-6 py-3 text-muted">{r.submittedAt ? formatDate(r.submittedAt) : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </>
      )}
    </div>
  )
}