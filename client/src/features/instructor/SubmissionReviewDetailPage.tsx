import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  Trophy,
  Save,
  ShieldAlert,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { Button } from '@/components/ui/Button'
import { getErrorMessage } from '@/lib/api'
import { formatDate, formatRelative } from '@/lib/format'
import {
  fetchSubmissionDetail,
  gradeSubmission,
  triggerPlagiarismCheck,
  triggerAiEvaluation,
} from './api'

export function SubmissionReviewDetailPage() {
  const { submissionId } = useParams<{ submissionId: string }>()
  const queryClient = useQueryClient()

  const [overrideScore, setOverrideScore] = useState<number | ''>('')
  const [overrideFeedback, setOverrideFeedback] = useState('')
  const [gradeSuccess, setGradeSuccess] = useState(false)

  const {
    data: sub,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['submission-detail', submissionId],
    queryFn: async () => {
      if (!submissionId) throw new Error('Missing submission ID')
      const detail = await fetchSubmissionDetail(submissionId)
      if (detail.grade?.score !== undefined) {
        setOverrideScore(detail.grade.score)
      }
      if (detail.grade?.feedback) {
        setOverrideFeedback(detail.grade.feedback)
      }
      return detail
    },
    enabled: Boolean(submissionId),
  })

  // Grade Submission Mutation
  const gradeMutation = useMutation({
    mutationFn: (payload: { score?: number; feedback?: string; useAiScore?: boolean }) => {
      if (!submissionId) throw new Error('Missing submission ID')
      return gradeSubmission(submissionId, payload)
    },
    onSuccess: () => {
      setGradeSuccess(true)
      setTimeout(() => setGradeSuccess(false), 3000)
      queryClient.invalidateQueries({ queryKey: ['submission-detail', submissionId] })
    },
  })

  // Trigger Plagiarism Check
  const plagiarismMutation = useMutation({
    mutationFn: () => {
      if (!submissionId) throw new Error('Missing submission ID')
      return triggerPlagiarismCheck(submissionId)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['submission-detail', submissionId] })
    },
  })

  // Trigger AI Evaluation
  const aiMutation = useMutation({
    mutationFn: () => {
      if (!submissionId) throw new Error('Missing submission ID')
      return triggerAiEvaluation(submissionId)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['submission-detail', submissionId] })
    },
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-96 lg:col-span-2 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </div>
    )
  }

  if (error || !sub) {
    return (
      <div className="mx-auto max-w-3xl py-8">
        <ErrorState message={getErrorMessage(error ?? 'Submission not found')} />
      </div>
    )
  }

  const maxScore = sub.assignment?.maxScore ?? 100
  const isPlagiarized = (sub.plagiarismScore ?? 0) >= (sub.assignment?.similarityThreshold ?? 40)

  const handleApproveAiGrade = () => {
    gradeMutation.mutate({ useAiScore: true })
  }

  const handleManualGradeSubmit = () => {
    if (overrideScore === '') return
    gradeMutation.mutate({
      score: Number(overrideScore),
      feedback: overrideFeedback,
      useAiScore: false,
    })
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to={`/instructor/assignments/${sub.assignment?._id}/submissions`}
            className="flex size-9 items-center justify-center rounded-xl border border-border bg-surface text-muted hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Submission: {sub.student?.name || 'Student'}
            </h1>
            <p className="text-sm text-muted">
              Assignment: <span className="font-semibold text-foreground">{sub.assignment?.title}</span> •
              Submitted {formatRelative(sub.submittedAt)} ({formatDate(sub.submittedAt)})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {gradeSuccess && (
            <span className="flex items-center gap-1.5 text-sm font-medium text-success">
              <CheckCircle2 className="size-4" /> Grade recorded
            </span>
          )}
          {sub.grade?.score !== undefined ? (
            <Badge tone="success">
              Current Grade: {sub.grade.score} / {maxScore} pts
            </Badge>
          ) : (
            <Badge tone="warning">Pending Grade</Badge>
          )}
        </div>
      </div>

      {gradeMutation.isError && (
        <ErrorState message={getErrorMessage(gradeMutation.error)} />
      )}

      {/* Grid: Left = Submission Content, Right = AI Evaluation & Plagiarism & Grading */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left 2 Cols: Submitted Content */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Submitted Work</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="whitespace-pre-wrap break-words rounded-xl bg-surface-muted p-4 font-mono text-sm text-foreground border border-border overflow-x-auto min-h-[300px]">
                {sub.content || '(Empty submission content)'}
              </pre>
            </CardContent>
          </Card>
        </div>

        {/* Right Col: AI & Plagiarism & Grading */}
        <div className="space-y-6">
          {/* 1. Plagiarism Analysis Card */}
          <Card className={isPlagiarized ? 'border-danger/50' : ''}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldAlert className="size-4 text-primary" /> Plagiarism Detection
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => plagiarismMutation.mutate()}
                disabled={plagiarismMutation.isPending}
                title="Re-run Scan"
              >
                <RefreshCw className={`size-3.5 ${plagiarismMutation.isPending ? 'animate-spin' : ''}`} />
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted">Similarity Score:</span>
                <span
                  className={`text-lg font-bold ${
                    isPlagiarized ? 'text-danger' : (sub.plagiarismScore ?? 0) > 20 ? 'text-warning' : 'text-success'
                  }`}
                >
                  {sub.plagiarismScore !== undefined ? `${sub.plagiarismScore}%` : 'Not run yet'}
                </span>
              </div>

              {isPlagiarized && (
                <div className="flex items-start gap-2 rounded-xl bg-danger/10 p-3 text-xs text-danger">
                  <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                  <span>Exceeds instructor similarity threshold ({sub.assignment?.similarityThreshold ?? 40}%). Check against external sources.</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 2. Automated AI Grade & Evaluation Card */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="size-4 text-primary" /> AI Evaluation
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => aiMutation.mutate()}
                disabled={aiMutation.isPending}
                title="Re-run AI Evaluation"
              >
                <RefreshCw className={`size-3.5 ${aiMutation.isPending ? 'animate-spin' : ''}`} />
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {sub.aiEvaluation ? (
                <>
                  <div className="flex items-center justify-between border-b border-border pb-3">
                    <span className="text-sm font-medium text-muted">Suggested Score:</span>
                    <span className="text-xl font-bold text-foreground">
                      {sub.aiEvaluation.suggestedScore} <span className="text-sm font-normal text-muted">/ {maxScore}</span>
                    </span>
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-muted uppercase tracking-wider">AI Reasoning</p>
                    <p className="text-sm text-foreground leading-relaxed bg-surface-muted/60 p-3 rounded-xl border border-border">
                      {sub.aiEvaluation.feedback}
                    </p>
                  </div>

                  {sub.aiEvaluation.suggestions && sub.aiEvaluation.suggestions.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-muted uppercase tracking-wider">Suggestions</p>
                      <ul className="list-disc pl-4 text-xs text-muted space-y-1">
                        {sub.aiEvaluation.suggestions.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* 1-Click Approve AI Grade */}
                  <Button
                    onClick={handleApproveAiGrade}
                    disabled={gradeMutation.isPending}
                    fullWidth
                    className="mt-2"
                  >
                    <CheckCircle2 className="size-4" />
                    {gradeMutation.isPending ? 'Approving…' : `Approve AI Grade (${sub.aiEvaluation.suggestedScore} pts)`}
                  </Button>
                </>
              ) : (
                <div className="text-center py-4 space-y-3">
                  <p className="text-sm text-muted">No AI evaluation computed yet.</p>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => aiMutation.mutate()}
                    disabled={aiMutation.isPending}
                  >
                    <Sparkles className="size-4" /> Run AI Assessment
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 3. Manual Grade / Override Form */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Trophy className="size-4 text-primary" /> Grade Override
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1.5">
                  Score (out of {maxScore})
                </label>
                <input
                  type="number"
                  min="0"
                  max={maxScore}
                  value={overrideScore}
                  onChange={(e) => setOverrideScore(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder={`0 - ${maxScore}`}
                  className="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-foreground focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1.5">
                  Instructor Feedback
                </label>
                <textarea
                  rows={3}
                  value={overrideFeedback}
                  onChange={(e) => setOverrideFeedback(e.target.value)}
                  placeholder="Provide personalized commentary and suggestions for the student…"
                  className="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-foreground focus:outline-none"
                />
              </div>

              <Button
                variant="secondary"
                fullWidth
                onClick={handleManualGradeSubmit}
                disabled={gradeMutation.isPending || overrideScore === ''}
              >
                <Save className="size-4" />
                {gradeMutation.isPending ? 'Saving…' : 'Save Grade Override'}
              </Button>

              {gradeMutation.isError && (
                <p className="text-sm font-medium text-danger">
                  {getErrorMessage(gradeMutation.error)}
                </p>
              )}
              {gradeSuccess && (
                <p className="flex items-center gap-1.5 text-sm font-medium text-success">
                  <CheckCircle2 className="size-4" /> Grade saved
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
