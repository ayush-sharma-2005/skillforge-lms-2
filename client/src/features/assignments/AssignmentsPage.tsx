import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ClipboardList, FileText, Code2, Paperclip, Calendar, Trophy } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { getErrorMessage } from '@/lib/api'
import { formatDate, formatRelative } from '@/lib/format'
import { fetchCourseAssignments, fetchSubmissionDetail } from './api'
import type { Assignment, Submission } from './types'

const typeIcons = {
  text: FileText,
  code: Code2,
  file: Paperclip,
}

const typeLabels = {
  text: 'Text',
  code: 'Code',
  file: 'File Upload',
}

interface AssignmentWithSubmission {
  assignment: Assignment
  submission: Submission | null
}

export function AssignmentsPage() {
  const { courseId } = useParams<{ courseId: string }>()
  const [items, setItems] = useState<AssignmentWithSubmission[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!courseId) return
    setLoading(true)
    setError(null)
    try {
      const { assignments } = await fetchCourseAssignments(courseId)
      // For each assignment, try to fetch the student's own submission
      const withSubs = await Promise.all(
        assignments.map(async (assignment) => {
          try {
            const { submission } = await fetchSubmissionDetail(assignment._id)
            return { assignment, submission }
          } catch {
            return { assignment, submission: null }
          }
        }),
      )
      setItems(withSubs)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [courseId])

  useEffect(() => {
    void load()
  }, [load])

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
        <ErrorState message={error} onRetry={load} />
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <EmptyState
          icon={<ClipboardList size={28} />}
          title="No assignments for this course"
          description="Your instructor hasn't posted any assignments yet. Check back later."
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold text-foreground mb-6">Assignments</h1>
      <div className="space-y-4">
        {items.map(({ assignment, submission }) => {
          const Icon = typeIcons[assignment.type]
          const statusTone =
            submission?.status === 'graded'
              ? 'success'
              : submission?.status === 'submitted'
                ? 'brand'
                : submission?.status === 'flagged'
                  ? 'danger'
                  : 'neutral'
          const statusLabel =
            submission?.status === 'graded'
              ? 'Graded'
              : submission?.status === 'submitted'
                ? 'Submitted'
                : submission?.status === 'flagged'
                  ? 'Flagged'
                  : 'Not Submitted'

          return (
            <Link
              key={assignment._id}
              to={`/courses/${courseId}/assignments/${assignment._id}`}
              className="block"
            >
              <Card className="hover:border-border-strong transition-colors cursor-pointer">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="mt-0.5 shrink-0 rounded-lg bg-surface-muted p-2 text-primary">
                        <Icon size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground truncate">{assignment.title}</p>
                        <p className="mt-0.5 text-sm text-muted line-clamp-2">{assignment.description}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
                          <span className="flex items-center gap-1">
                            <Trophy size={12} />
                            {assignment.maxScore} pts
                          </span>
                          {assignment.dueDate && (
                            <span className="flex items-center gap-1">
                              <Calendar size={12} />
                              Due {formatDate(assignment.dueDate)}
                            </span>
                          )}
                          <Badge tone="neutral">{typeLabels[assignment.type]}</Badge>
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0">
                      <Badge tone={statusTone}>{statusLabel}</Badge>
                    </div>
                  </div>
                  {submission?.status === 'graded' && submission.score !== undefined && (
                    <div className="mt-3 flex items-center gap-2 text-xs text-muted border-t border-border pt-3">
                      <span className="font-medium text-success">
                        Score: {submission.score}/{assignment.maxScore}
                      </span>
                      <span>·</span>
                      <span>Reviewed {formatRelative(submission.submittedAt)}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
