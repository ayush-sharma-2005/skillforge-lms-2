import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Calendar,
  Trophy,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Lightbulb,
  Users,
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { Button } from '@/components/ui/Button'
import { getErrorMessage } from '@/lib/api'
import { formatDate, formatRelative } from '@/lib/format'
import { fetchAssignment, submitAssignment, submitQuizAnswers, fetchMyAssignedReviews } from './api'
import type { Assignment, Submission, PeerReview } from './types'

interface AssignmentDetailData {
  assignment: Assignment
  submission: Submission | null
  receivedReviews: PeerReview[]
}

export function AssignmentDetailPage() {
  const { courseId, assignmentId } = useParams<{ courseId: string; assignmentId: string }>()
  const queryClient = useQueryClient()
  const [content, setContent] = useState('')
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({})
  const [now] = useState(() => Date.now())

  const {
    data,
    isLoading: loading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['assignment-detail', assignmentId],
    queryFn: async (): Promise<AssignmentDetailData> => {
      if (!assignmentId) throw new Error('Missing assignment ID')
      const [assignRes, reviewsRes] = await Promise.all([
        fetchAssignment(assignmentId),
        fetchMyAssignedReviews(),
      ])

      const sub: Submission | null = assignRes.submission

      const received = assignRes.assignment.allowPeerReview
        ? (reviewsRes.reviews ?? []).filter(
            (r) => r.assignmentId === assignmentId && r.status === 'submitted',
          )
        : []

      return {
        assignment: assignRes.assignment,
        submission: sub,
        receivedReviews: received,
      }
    },
    enabled: Boolean(assignmentId),
  })

  const submitMutation = useMutation({
    mutationFn: async (submittedContent: string) => {
      if (!assignmentId) throw new Error('Missing assignment ID')
      return submitAssignment(assignmentId, submittedContent)
    },
    onSuccess: (res) => {
      setContent('')
      queryClient.setQueryData<AssignmentDetailData | undefined>(
        ['assignment-detail', assignmentId],
        (old) => (old ? { ...old, submission: res.submission } : old),
      )
    },
  })

  const quizMutation = useMutation({
    mutationFn: async (answers: { questionId: string; selectedIndex: number }[]) => {
      if (!assignmentId) throw new Error('Missing assignment ID')
      return submitQuizAnswers(assignmentId, answers)
    },
    onSuccess: (res) => {
      setQuizAnswers({})
      queryClient.setQueryData<AssignmentDetailData | undefined>(
        ['assignment-detail', assignmentId],
        (old) => (old ? { ...old, submission: res.submission } : old),
      )
    },
  })

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 space-y-4">
        <Skeleton className="h-6 w-32 mb-2" />
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-48 w-full mt-4" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />
      </div>
    )
  }

  const { assignment, submission, receivedReviews } = data

  const isDueSoon = Boolean(
    assignment.dueDate &&
      (new Date(assignment.dueDate).getTime() - now) / 86400000 < 2,
  )
  const isOverdue = Boolean(
    assignment.dueDate && new Date(assignment.dueDate).getTime() < now,
  )

  const isMcq = assignment.type === 'mcq'
  const quizQuestions = assignment.questions ?? []
  const allAnswered =
    quizQuestions.length > 0 && quizQuestions.every((q) => quizAnswers[q._id] !== undefined)

  const handleQuizSubmit = () => {
    if (!allAnswered || quizMutation.isPending) return
    quizMutation.mutate(
      quizQuestions.flatMap((q) => {
        const selectedIndex = quizAnswers[q._id]
        return selectedIndex === undefined ? [] : [{ questionId: q._id, selectedIndex }]
      }),
    )
  }

  const handleSubmit = () => {
    if (!content.trim() || submitMutation.isPending) return
    submitMutation.mutate(content)
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-6">
      <Link
        to={`/courses/${courseId}/assignments`}
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground transition-colors"
      >
        <ArrowLeft size={14} />
        Back to Assignments
      </Link>

      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <CardTitle className="text-xl">{assignment.title}</CardTitle>
            <Badge tone="neutral">{assignment.type === 'code' ? 'Code' : assignment.type === 'file' ? 'File Upload' : assignment.type === 'mcq' ? 'MCQ Quiz' : 'Text'}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-muted text-sm leading-relaxed">{assignment.description}</p>
          <div className="flex flex-wrap gap-4 text-sm">
            <span className="flex items-center gap-1.5 text-muted">
              <Trophy size={14} className="text-primary" />
              Max score: <span className="font-semibold text-foreground">{assignment.maxScore}</span>
            </span>
            {assignment.dueDate && (
              <span
                className={`flex items-center gap-1.5 ${isOverdue ? 'text-danger' : isDueSoon ? 'text-warning' : 'text-muted'}`}
              >
                <Calendar size={14} />
                Due: <span className="font-semibold">{formatDate(assignment.dueDate)}</span>
                {isOverdue && ' (Overdue)'}
                {!isOverdue && isDueSoon && ' (Due soon)'}
              </span>
            )}
            {assignment.allowPeerReview && (
              <span className="flex items-center gap-1.5 text-muted">
                <Users size={14} className="text-primary" />
                Peer review enabled
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Submission area */}
      {!submission && isMcq ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Quiz · {quizQuestions.length} questions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {isOverdue && (
              <div className="flex items-center gap-2 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
                <AlertTriangle size={14} />
                This assignment is past its due date.
              </div>
            )}
            <p className="text-xs text-muted">
              You get one attempt. Your score is shown immediately after you submit.
            </p>

            {quizQuestions.map((q, qi) => (
              <fieldset key={q._id} className="space-y-2">
                <legend className="text-sm font-semibold text-foreground">
                  {qi + 1}. {q.text}{' '}
                  <span className="font-normal text-muted">
                    ({q.points} {q.points === 1 ? 'pt' : 'pts'})
                  </span>
                </legend>
                {q.options.map((opt, oi) => (
                  <label
                    key={oi}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors ${
                      quizAnswers[q._id] === oi
                        ? 'border-primary bg-primary/5 text-foreground'
                        : 'border-border text-foreground hover:bg-surface-muted'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`q-${q._id}`}
                      checked={quizAnswers[q._id] === oi}
                      onChange={() => setQuizAnswers((prev) => ({ ...prev, [q._id]: oi }))}
                      className="size-4"
                    />
                    {opt}
                  </label>
                ))}
              </fieldset>
            ))}

            {quizMutation.isError && (
              <p className="text-sm text-danger">{getErrorMessage(quizMutation.error)}</p>
            )}
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-muted">
                {Object.keys(quizAnswers).length} / {quizQuestions.length} answered
              </span>
              <Button onClick={handleQuizSubmit} disabled={quizMutation.isPending || !allAnswered} size="sm">
                {quizMutation.isPending ? 'Grading…' : 'Submit Quiz'}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : !submission ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Your Submission</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {isOverdue && (
              <div className="flex items-center gap-2 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
                <AlertTriangle size={14} />
                This assignment is past its due date.
              </div>
            )}
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={assignment.type === 'code' ? 'Paste your code here…' : 'Write your answer here…'}
              className="w-full min-h-[180px] rounded-lg border border-border bg-surface-muted p-3 text-sm text-foreground placeholder:text-muted focus:border-border-strong focus:outline-none resize-y font-mono"
            />
            {submitMutation.isError && (
              <p className="text-sm text-danger">{getErrorMessage(submitMutation.error)}</p>
            )}
            <div className="flex justify-end">
              <Button
                onClick={handleSubmit}
                disabled={submitMutation.isPending || !content.trim()}
                size="sm"
              >
                {submitMutation.isPending ? 'Submitting…' : 'Submit Assignment'}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Submitted content */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Your Submission</CardTitle>
                <Badge
                  tone={
                    submission.status === 'graded'
                      ? 'success'
                      : submission.status === 'flagged'
                        ? 'danger'
                        : 'brand'
                  }
                >
                  {submission.status === 'graded'
                    ? 'Graded'
                    : submission.status === 'flagged'
                      ? 'Flagged'
                      : 'Submitted'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs text-muted">
                Submitted {formatRelative(submission.submittedAt)}
              </p>
              {isMcq && submission.answers ? (
                <div className="space-y-5">
                  {quizQuestions.map((q, qi) => {
                    const result = submission.answers?.find((a) => a.questionId === q._id)
                    return (
                      <div key={q._id} className="space-y-2">
                        <p className="flex items-start gap-1.5 text-sm font-semibold text-foreground">
                          {result?.isCorrect ? (
                            <CheckCircle size={16} className="mt-0.5 shrink-0 text-success" />
                          ) : (
                            <XCircle size={16} className="mt-0.5 shrink-0 text-danger" />
                          )}
                          <span>
                            {qi + 1}. {q.text}{' '}
                            <span className="font-normal text-muted">
                              ({result?.pointsAwarded ?? 0} / {q.points})
                            </span>
                          </span>
                        </p>
                        <ul className="space-y-1 pl-6">
                          {q.options.map((opt, oi) => {
                            const isCorrectOption = result?.correctIndex === oi
                            const isMyWrongPick = result?.selectedIndex === oi && !result.isCorrect
                            return (
                              <li
                                key={oi}
                                className={`rounded-md px-2.5 py-1.5 text-sm ${
                                  isCorrectOption
                                    ? 'bg-success/10 text-success font-medium'
                                    : isMyWrongPick
                                      ? 'bg-danger/10 text-danger'
                                      : 'text-muted'
                                }`}
                              >
                                {opt}
                                {isCorrectOption && ' — correct answer'}
                                {result?.selectedIndex === oi && ' — your answer'}
                              </li>
                            )
                          })}
                        </ul>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <pre className="whitespace-pre-wrap break-words rounded-lg bg-surface-muted p-3 text-sm text-foreground font-mono border border-border">
                  {submission.content}
                </pre>
              )}

              {/* Score */}
              {submission.status === 'graded' && submission.score !== undefined && (
                <div className="flex items-center gap-2 rounded-lg bg-success/10 px-3 py-2.5">
                  <CheckCircle size={16} className="text-success" />
                  <span className="text-sm font-semibold text-success">
                    Score: {submission.score} / {assignment.maxScore}
                  </span>
                </div>
              )}

              {/* Instructor feedback */}
              {submission.feedback && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-muted uppercase tracking-wide">{isMcq ? 'Result' : 'Instructor Feedback'}</p>
                  <p className="text-sm text-foreground leading-relaxed">{submission.feedback}</p>
                </div>
              )}

              {/* Plagiarism warning */}
              {submission.plagiarismScore !== undefined && submission.plagiarismScore > 30 && (
                <div className="flex items-start gap-2 rounded-lg bg-warning/10 px-3 py-2.5 text-sm text-warning">
                  <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                  <span>
                    Plagiarism score: <strong>{submission.plagiarismScore}%</strong>. This submission has been
                    flagged for review.
                  </span>
                </div>
              )}

              {/* AI Evaluation */}
              {submission.aiEvaluation && (
                <div className="space-y-3 rounded-lg border border-border bg-surface-muted p-4">
                  <p className="text-xs font-semibold text-muted uppercase tracking-wide flex items-center gap-1.5">
                    <Lightbulb size={13} />
                    AI Evaluation
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted">AI Score:</span>
                    <span className="font-semibold text-foreground">
                      {submission.aiEvaluation.score} / {assignment.maxScore}
                    </span>
                  </div>
                  <p className="text-sm text-foreground leading-relaxed">{submission.aiEvaluation.feedback}</p>
                  {(submission.aiEvaluation.suggestions?.length ?? 0) > 0 && (
                    <div className="space-y-1">
                      <p className="text-xs text-muted font-medium">Suggestions for improvement:</p>
                      <ul className="space-y-1">
                        {submission.aiEvaluation.suggestions.map((s, i) => (
                          <li key={i} className="flex items-start gap-1.5 text-sm text-muted">
                            <span className="mt-1.5 size-1.5 rounded-full bg-primary shrink-0" />
                            {s}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Peer reviews received */}
          {assignment.allowPeerReview && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Users size={16} />
                  Peer Reviews Received
                </CardTitle>
              </CardHeader>
              <CardContent>
                {receivedReviews.length === 0 ? (
                  <p className="text-sm text-muted">No peer reviews received yet.</p>
                ) : (
                  <div className="space-y-4">
                    {receivedReviews.map((review) => (
                      <div
                        key={review._id}
                        className="rounded-lg border border-border bg-surface-muted p-4 space-y-2"
                      >
                        {review.score !== undefined && (
                          <p className="text-sm font-semibold text-foreground">
                            Score: {review.score} / {assignment.maxScore}
                          </p>
                        )}
                        {review.feedback && (
                          <p className="text-sm text-muted leading-relaxed">{review.feedback}</p>
                        )}
                        {review.codeComments.length > 0 && (
                          <div className="space-y-1 mt-2">
                            <p className="text-xs text-muted font-medium">Code comments:</p>
                            {review.codeComments.map((cc, i) => (
                              <div key={i} className="text-xs text-muted">
                                <span className="font-mono font-semibold text-foreground">
                                  Line {cc.lineNumber}:
                                </span>{' '}
                                {cc.comment}
                              </div>
                            ))}
                          </div>
                        )}
                        <p className="text-xs text-muted">
                          Reviewed {formatRelative(review.submittedAt)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
