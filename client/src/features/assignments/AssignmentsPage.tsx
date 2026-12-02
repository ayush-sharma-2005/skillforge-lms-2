import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ClipboardList, FileText, Code2, Paperclip, ListChecks, Calendar, Trophy } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { getErrorMessage } from '@/lib/api'
import { formatDate, formatRelative } from '@/lib/format'
import { fetchCourseAssignments, fetchAssignment } from './api'
import type { Assignment, Submission } from './types'

const typeIcons = {
  text: FileText,
  code: Code2,
  file: Paperclip,
  mcq: ListChecks,
}

const typeLabels = {
  text: 'Text',
  code: 'Code',
  file: 'File Upload',
  mcq: 'MCQ Quiz',
}

interface AssignmentWithSubmission {
  assignment: Assignment
  submission: Submission | null
}

export function AssignmentsPage() {
  const { courseId } = useParams<{ courseId: string }>()

  const {
    data: items = [],
    isLoading: loading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['assignments', courseId],
    queryFn: async (): Promise<AssignmentWithSubmission[]> => {
      if (!courseId) return []
      const { assignments } = await fetchCourseAssignments(courseId)
      return Promise.all(
        assignments.map(async (assignment) => {
          try {
            const { submission } = await fetchAssignment(assignment._id)
            return { assignment, submission }
          } catch {
            return { assignment, submission: null }
          }
        }),
      )
    },
    enabled: Boolean(courseId),
  })

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 space-y-4">
        <Skeleton className="h-8 w-48 mb-6" />
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Course Assignments</h1>
          <p className="mt-1 text-sm text-muted">Complete projects and receive feedback</p>
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<ClipboardList size={32} />}
          title="No assignments yet"
          description="Your instructor hasn't posted any assignments for this course."
        />
      ) : (
        <div className="space-y-4">
          {items.map(({ assignment, submission }) => {
            const Icon = typeIcons[assignment.type] || FileText
            const isSubmitted = Boolean(submission)
            const isGraded = submission?.status === 'graded'

            return (
              <Link
                key={assignment._id}
                to={`/courses/${courseId}/assignments/${assignment._id}`}
                className="block group"
              >
                <Card className="p-5 transition-shadow group-hover:shadow-float">
                  <CardContent className="p-0">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <div className="mt-0.5 rounded-lg bg-surface-muted p-2 text-primary">
                          <Icon size={20} />
                        </div>
                        <div>
                          <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                            {assignment.title}
                          </h3>
                          <p className="mt-1 line-clamp-1 text-sm text-muted">
                            {assignment.description}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted">
                            <span className="flex items-center gap-1">
                              <Trophy size={13} />
                              {assignment.maxScore} points
                            </span>
                            {assignment.dueDate && (
                              <span className="flex items-center gap-1">
                                <Calendar size={13} />
                                Due {formatDate(assignment.dueDate)}
                              </span>
                            )}
                            {assignment.allowPeerReview && (
                              <Badge tone="brand">Peer Review Enabled</Badge>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <Badge tone="neutral">{typeLabels[assignment.type]}</Badge>
                        {isGraded ? (
                          <Badge tone="success">
                            {submission.score} / {assignment.maxScore} pts
                          </Badge>
                        ) : isSubmitted ? (
                          <Badge tone="brand">Submitted</Badge>
                        ) : (
                          <Badge tone="warning">Not Submitted</Badge>
                        )}
                        {isSubmitted && submission?.submittedAt && (
                          <span className="text-[11px] text-muted">
                            {formatRelative(submission.submittedAt)}
                          </span>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
