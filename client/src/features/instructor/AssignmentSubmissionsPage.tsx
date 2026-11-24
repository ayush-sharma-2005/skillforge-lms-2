import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Sparkles,
  Users,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge, EmptyState, Skeleton } from '@/components/ui/Feedback'
import { formatDate, formatRelative } from '@/lib/format'
import { fetchAssignmentSubmissions } from './api'
import type { InstructorSubmissionDetail } from './types'

export function AssignmentSubmissionsPage() {
  const { assignmentId } = useParams<{ assignmentId: string }>()

  const { data, isLoading } = useQuery({
    queryKey: ['assignment-submissions', assignmentId],
    queryFn: () => (assignmentId ? fetchAssignmentSubmissions(assignmentId) : Promise.resolve({ submissions: [], count: 0 })),
    enabled: Boolean(assignmentId),
  })

  const submissions = data?.submissions ?? []

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          to="/instructor/assignments"
          className="flex size-9 items-center justify-center rounded-xl border border-border bg-surface text-muted hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Student Submissions</h1>
          <p className="text-sm text-muted">Review, grade, and approve AI evaluations</p>
        </div>
      </div>

      {/* Submissions list */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Submitted Work ({submissions.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : submissions.length === 0 ? (
            <EmptyState
              icon={<Users className="size-8" />}
              title="No submissions received yet"
              description="Student submissions will appear here once submitted."
            />
          ) : (
            <div className="divide-y divide-border overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs font-semibold text-muted uppercase">
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Submitted</th>
                    <th className="py-3 px-4">Plagiarism Risk</th>
                    <th className="py-3 px-4">AI Suggested</th>
                    <th className="py-3 px-4">Final Score</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {submissions.map((sub: InstructorSubmissionDetail) => {
                    const isPlagiarized = (sub.plagiarismScore ?? 0) >= (sub.assignment?.similarityThreshold ?? 40)
                    return (
                      <tr key={sub._id} className="hover:bg-surface-muted/30 transition-colors">
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-foreground">{sub.student?.name || 'Student'}</p>
                          <p className="text-xs text-muted">{sub.student?.email}</p>
                        </td>
                        <td className="py-3.5 px-4 text-muted">
                          <span title={formatDate(sub.submittedAt)}>
                            {formatRelative(sub.submittedAt)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          {sub.plagiarismScore !== undefined ? (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                isPlagiarized
                                  ? 'bg-danger/10 text-danger'
                                  : (sub.plagiarismScore ?? 0) > 20
                                  ? 'bg-warning/10 text-warning'
                                  : 'bg-success/10 text-success'
                              }`}
                            >
                              {isPlagiarized && <AlertTriangle className="size-3" />}
                              {sub.plagiarismScore}%
                            </span>
                          ) : (
                            <span className="text-xs text-muted">Not scanned</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {sub.aiEvaluation ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                              <Sparkles className="size-3" />
                              {sub.aiEvaluation.suggestedScore} pts
                            </span>
                          ) : (
                            <span className="text-xs text-muted">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {sub.grade?.score !== undefined ? (
                            <Badge tone="success">
                              <CheckCircle2 className="mr-1 size-3" /> {sub.grade.score} / {sub.assignment?.maxScore ?? 100}
                            </Badge>
                          ) : (
                            <Badge tone="warning">
                              <Clock className="mr-1 size-3" /> Needs Grading
                            </Badge>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Link
                            to={`/instructor/submissions/${sub._id}/review`}
                            className="inline-flex items-center rounded-lg bg-surface border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-muted transition-colors shadow-soft"
                          >
                            Grade & Review
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
