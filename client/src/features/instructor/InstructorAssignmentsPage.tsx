import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ClipboardCheck,
  Plus,
  Calendar,
  Trophy,
  Users,
  Sparkles,
  BookOpen,
  ArrowRight,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge, EmptyState, Skeleton } from '@/components/ui/Feedback'
import { Button } from '@/components/ui/Button'
import { getErrorMessage } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { fetchInstructorDashboard, fetchInstructorAssignments, createAssignment, type CreateAssignmentPayload } from './api'
import type { InstructorAssignment } from './types'
import {
  McqQuestionBuilder,
  emptyQuestion,
  isQuestionValid,
  toQuestionPayload,
  type McqDraft,
} from './McqQuestionBuilder'

export function InstructorAssignmentsPage() {
  const queryClient = useQueryClient()
  const [selectedCourseId, setSelectedCourseId] = useState<string>('')
  const [showCreateModal, setShowCreateModal] = useState(false)

  // Form states
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [assignmentType, setAssignmentType] = useState<'text' | 'code' | 'file' | 'mcq'>('text')
  const [dueDate, setDueDate] = useState('')
  const [maxScore, setMaxScore] = useState(100)
  const [isPeerReviewEnabled, setIsPeerReviewEnabled] = useState(false)
  const [aiEvaluationEnabled, setAiEvaluationEnabled] = useState(true)
  const [questions, setQuestions] = useState<McqDraft[]>([emptyQuestion()])

  const isMcq = assignmentType === 'mcq'
  const mcqReady = !isMcq || (questions.length > 0 && questions.every(isQuestionValid))

  // Fetch instructor's courses
  const { data: dashboardData, isLoading: isDashboardLoading } = useQuery({
    queryKey: ['instructor', 'dashboard'],
    queryFn: fetchInstructorDashboard,
  })

  const courses = dashboardData?.courses ?? []
  const activeCourseId = selectedCourseId || (courses[0]?.courseId ?? '')

  // Fetch assignments for selected course
  const { data: assignments = [], isLoading: isAssignmentsLoading } = useQuery({
    queryKey: ['instructor-assignments', activeCourseId],
    queryFn: () => (activeCourseId ? fetchInstructorAssignments(activeCourseId) : Promise.resolve([])),
    enabled: Boolean(activeCourseId),
  })

  // Create Assignment Mutation
  const createMutation = useMutation({
    mutationFn: async () => {
      const payload: CreateAssignmentPayload = {
        courseId: activeCourseId,
        title,
        description,
        assignmentType,
        dueDate: dueDate ? new Date(dueDate).toISOString() : new Date(Date.now() + 7 * 86400000).toISOString(),
        // For MCQ the server sums the question points, so maxScore is not sent.
        ...(isMcq
          ? { questions: toQuestionPayload(questions) }
          : { maxScore: Number(maxScore), isPeerReviewEnabled, aiEvaluationEnabled }),
        isPublished: true,
      }
      return createAssignment(payload)
    },
    onSuccess: () => {
      setShowCreateModal(false)
      setTitle('')
      setDescription('')
      setAssignmentType('text')
      setQuestions([emptyQuestion()])
      queryClient.invalidateQueries({ queryKey: ['instructor-assignments', activeCourseId] })
    },
  })

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Assignments & Grading</h1>
          <p className="mt-1 text-muted">Review student code, approve AI evaluations, and monitor plagiarism</p>
        </div>

        <Button onClick={() => setShowCreateModal(true)} disabled={!activeCourseId}>
          <Plus className="size-4" /> Create Assignment
        </Button>
      </div>

      {/* Course filter bar */}
      {courses.length > 0 && (
        <div className="flex items-center gap-3">
          <BookOpen className="size-5 text-primary" />
          <span className="text-sm font-medium text-foreground">Select Course:</span>
          <select
            value={activeCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="rounded-xl border border-border bg-surface px-4 py-2 text-sm text-foreground focus:outline-none"
          >
            {courses.map((c) => (
              <option key={c.courseId} value={c.courseId}>
                {c.title}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Content */}
      {isDashboardLoading || isAssignmentsLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
      ) : assignments.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="size-8" />}
          title="No assignments created yet"
          description="Create your first assignment to assess student learning."
          action={
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus className="size-4" /> Create Assignment
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4">
          {assignments.map((assignment: InstructorAssignment) => (
            <Card key={assignment._id} className="p-5">
              <CardContent className="p-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge tone="brand">{assignment.assignmentType.toUpperCase()}</Badge>
                    <h3 className="text-lg font-bold text-foreground">{assignment.title}</h3>
                  </div>
                  <p className="line-clamp-2 text-sm text-muted">{assignment.description}</p>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
                    <span className="flex items-center gap-1">
                      <Calendar className="size-3.5" /> Due {formatDate(assignment.dueDate)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Trophy className="size-3.5" /> Max {assignment.maxScore} pts
                    </span>
                    {assignment.isPeerReviewEnabled && (
                      <span className="flex items-center gap-1 text-primary">
                        <Users className="size-3.5" /> Peer Review Enabled
                      </span>
                    )}
                    {assignment.aiEvaluationEnabled && (
                      <span className="flex items-center gap-1 text-success">
                        <Sparkles className="size-3.5" /> AI Assisted
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex sm:flex-col items-end gap-2 shrink-0">
                  <Link
                    to={`/instructor/assignments/${assignment._id}/submissions`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient px-4 py-2 text-sm font-semibold text-on-primary shadow-soft hover:shadow-float transition-all"
                  >
                    View Submissions
                    <ArrowRight className="size-4" />
                  </Link>
                  {assignment.isPeerReviewEnabled && (
                    <Link
                      to="/instructor/peer-reviews"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-muted transition-all"
                    >
                      <Users className="size-3.5 text-primary" />
                      Assign Peer Reviews
                    </Link>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Assignment Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <Card className={`w-full shadow-float max-h-[90vh] overflow-y-auto ${isMcq ? 'max-w-2xl' : 'max-w-lg'}`}>
            <div className="p-6 space-y-4">
              <h2 className="text-xl font-bold text-foreground">Create Assignment</h2>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Build a REST API with Express and Zod"
                  className="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-foreground focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Instructions / Prompt</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the problem, input requirements, and evaluation rubric…"
                  className="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-foreground focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Type</label>
                  <select
                    value={assignmentType}
                    onChange={(e) => setAssignmentType(e.target.value as 'text' | 'code' | 'file' | 'mcq')}
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none"
                  >
                    <option value="text">Text Response</option>
                    <option value="code">Source Code</option>
                    <option value="file">File Upload</option>
                    <option value="mcq">MCQ Quiz (auto-graded)</option>
                  </select>
                </div>

                {!isMcq && (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Max Score</label>
                  <input
                    type="number"
                    min="10"
                    max="1000"
                    value={maxScore}
                    onChange={(e) => setMaxScore(Number(e.target.value))}
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none"
                  />
                </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Due Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none"
                  />
                </div>
              </div>

              {isMcq && (
                <>
                  <McqQuestionBuilder questions={questions} onChange={setQuestions} />
                  <p className="text-xs text-muted">
                    Students are graded instantly when they submit — one attempt per student. Total
                    marks are the sum of the question points.
                  </p>
                </>
              )}

              {!isMcq && (
              <div className="space-y-2 pt-2">
                <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aiEvaluationEnabled}
                    onChange={(e) => setAiEvaluationEnabled(e.target.checked)}
                    className="rounded border-border text-primary focus:ring-ring"
                  />
                  <span>Enable Automated AI Evaluation & Suggested Grading</span>
                </label>

                <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPeerReviewEnabled}
                    onChange={(e) => setIsPeerReviewEnabled(e.target.checked)}
                    className="rounded border-border text-primary focus:ring-ring"
                  />
                  <span>Enable Peer Reviews (students review 2 peers)</span>
                </label>
              </div>
              )}

              {createMutation.isError && (
                <p className="text-sm text-danger">{getErrorMessage(createMutation.error)}</p>
              )}

              <div className="flex justify-end gap-3 pt-3">
                <Button variant="secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={() => createMutation.mutate()}
                  disabled={createMutation.isPending || !title.trim() || !mcqReady}
                >
                  {createMutation.isPending ? 'Creating…' : 'Create Assignment'}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
