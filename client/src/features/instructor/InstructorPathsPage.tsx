import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Route,
  Plus,
  CheckCircle2,
  EyeOff,
  Trash2,
  ExternalLink,
  Layers,
  Sparkles,
  AlertCircle,
  Pencil,
  ArrowUp,
  ArrowDown,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { Field } from '@/components/ui/Field'
import { Select } from '@/components/ui/Select'
import { request, getErrorMessage } from '@/lib/api'
import { fetchInstructorDashboard } from './api'
import type { LearningPath } from '@/types'

interface InstructorLearningPathsResponse {
  learningPaths: Array<
    LearningPath & {
      courses: Array<{
        course: {
          _id: string
          title: string
          price?: number
          level?: string
          isPublished?: boolean
        }
        order: number
        prerequisites?: Array<string | { _id: string }>
      }>
    }
  >
}

type PathItem = InstructorLearningPathsResponse['learningPaths'][number]

const idOf = (ref: string | { _id: string }): string => (typeof ref === 'string' ? ref : ref._id)

export function InstructorPathsPage() {
  const queryClient = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Web Development')
  const [level, setLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner')
  const [thumbnail, setThumbnail] = useState('')
  // When set, the popup edits this path instead of creating a new one
  const [editingId, setEditingId] = useState<string | null>(null)
  // Prerequisites already saved on the path being edited (kept when saving)
  const [savedPrereqs, setSavedPrereqs] = useState<Record<string, string[]>>({})
  // Titles of courses already in the path (they may not be in the instructor's own list)
  const [pathCourseTitles, setPathCourseTitles] = useState<Record<string, string>>({})
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([])
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Fetch instructor's courses for the path builder picker
  const { data: dashboardData } = useQuery({
    queryKey: ['instructor', 'dashboard'],
    queryFn: fetchInstructorDashboard,
  })
  const instructorCourses = dashboardData?.courses ?? []

  // Fetch instructor's created learning paths
  const pathsQueryKey = ['instructor-learning-paths']
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: pathsQueryKey,
    queryFn: () => request<InstructorLearningPathsResponse>('/api/learning-paths/instructor/my-paths'),
  })

  const learningPaths = data?.learningPaths ?? []

  // Toggle publish status mutation
  const togglePublishMutation = useMutation({
    mutationFn: (id: string) =>
      request<{ learningPath: LearningPath }>(`/api/learning-paths/${id}/publish`, { method: 'PATCH' }),
    onSuccess: (res) => {
      toast.success(res.learningPath.isPublished ? 'Learning path published' : 'Learning path unpublished')
      queryClient.invalidateQueries({ queryKey: pathsQueryKey })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      request<{ message: string }>(`/api/learning-paths/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast.success('Learning path deleted')
      queryClient.invalidateQueries({ queryKey: pathsQueryKey })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const resetForm = () => {
    setShowModal(false)
    setEditingId(null)
    setTitle('')
    setDescription('')
    setCategory('Web Development')
    setLevel('beginner')
    setThumbnail('')
    setSelectedCourseIds([])
    setSavedPrereqs({})
    setPathCourseTitles({})
    setErrorMsg(null)
  }

  const openCreate = () => {
    resetForm()
    setShowModal(true)
  }

  const openEdit = (lp: PathItem) => {
    const ordered = [...(lp.courses ?? [])].sort((a, b) => a.order - b.order)
    setEditingId(lp._id)
    setTitle(lp.title)
    setDescription(lp.description)
    setCategory(lp.category)
    setLevel(lp.level)
    setThumbnail(lp.thumbnail ?? '')
    setSelectedCourseIds(ordered.map((c) => c.course._id))
    setSavedPrereqs(Object.fromEntries(ordered.map((c) => [c.course._id, (c.prerequisites ?? []).map(idOf)])))
    setPathCourseTitles(Object.fromEntries(ordered.map((c) => [c.course._id, c.course.title])))
    setErrorMsg(null)
    setShowModal(true)
  }

  // Create or update mutation
  const saveMutation = useMutation({
    mutationFn: async () => {
      // Keep each course's saved prerequisites, but only those that still come before it
      const coursesPayload = selectedCourseIds.map((courseId, idx) => ({
        course: courseId,
        order: idx + 1,
        prerequisites: (savedPrereqs[courseId] ?? []).filter((p) => selectedCourseIds.indexOf(p) >= 0 && selectedCourseIds.indexOf(p) < idx),
      }))

      const body = {
        title,
        description,
        category,
        level,
        ...(thumbnail.trim() ? { thumbnail: thumbnail.trim() } : {}),
        courses: coursesPayload,
      }

      // request() already JSON-encodes the body; do not stringify it twice.
      return editingId
        ? request<{ learningPath: LearningPath }>(`/api/learning-paths/${editingId}`, { method: 'PATCH', body })
        : request<{ learningPath: LearningPath }>('/api/learning-paths', { method: 'POST', body })
    },
    onSuccess: () => {
      toast.success(editingId ? 'Learning path updated' : 'Learning path created successfully!')
      resetForm()
      queryClient.invalidateQueries({ queryKey: pathsQueryKey })
      queryClient.invalidateQueries({ queryKey: ['learning-paths'] })
    },
    onError: (err) => setErrorMsg(getErrorMessage(err)),
  })

  const moveCourse = (index: number, direction: -1 | 1) => {
    setSelectedCourseIds((prev) => {
      const target = index + direction
      if (target < 0 || target >= prev.length) return prev
      const next = [...prev]
      const a = next[index]
      const b = next[target]
      if (a === undefined || b === undefined) return prev
      next[index] = b
      next[target] = a
      return next
    })
  }

  // Courses to choose from: the instructor's own, plus any already in the path
  const pickerCourses = [
    ...instructorCourses.map((c) => ({ id: c.courseId, title: c.title })),
    ...Object.entries(pathCourseTitles)
      .filter(([id]) => !instructorCourses.some((c) => c.courseId === id))
      .map(([id, t]) => ({ id, title: t })),
  ]
  const titleOf = (id: string) => pickerCourses.find((c) => c.id === id)?.title ?? 'Course'

  const toggleCourseSelection = (courseId: string) => {
    setSelectedCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    )
  }

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || title.length < 3) {
      setErrorMsg('Title must be at least 3 characters')
      return
    }
    if (!description.trim() || description.length < 10) {
      setErrorMsg('Description must be at least 10 characters')
      return
    }
    setErrorMsg(null)
    saveMutation.mutate()
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Manage Learning Paths</h1>
          <p className="mt-1 text-muted">
            Design multi-course structured paths with milestones and prerequisites
          </p>
        </div>

        <Button onClick={openCreate}>
          <Plus className="size-4" /> Create Learning Path
        </Button>
      </div>

      {isLoading && (
        <div className="space-y-4">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
      )}

      {isError && (
        <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />
      )}

      {!isLoading && !isError && learningPaths.length === 0 && (
        <EmptyState
          icon={<Route className="size-8" />}
          title="No Learning Paths Created"
          description="Create structured curricula by sequencing your courses into guided career paths."
          action={
            <Button onClick={openCreate}>
              <Plus className="size-4" /> Create Your First Path
            </Button>
          }
        />
      )}

      {/* Path List */}
      {!isLoading && !isError && learningPaths.length > 0 && (
        <div className="space-y-4">
          {learningPaths.map((lp) => (
            <Card key={lp._id} className="p-5 transition-shadow hover:shadow-float">
              <CardContent className="p-0 flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={lp.isPublished ? 'success' : 'neutral'}>
                      {lp.isPublished ? 'Published' : 'Draft'}
                    </Badge>
                    <Badge tone="brand">{lp.level.toUpperCase()}</Badge>
                    <span className="text-xs font-semibold text-muted uppercase tracking-wider">
                      {lp.category}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-foreground">{lp.title}</h3>
                  <p className="line-clamp-2 text-sm text-muted">{lp.description}</p>

                  <div className="flex items-center gap-4 text-xs text-muted">
                    <span className="flex items-center gap-1.5 font-medium text-foreground">
                      <Layers className="size-3.5 text-primary" />
                      {lp.courses?.length ?? 0} courses in path
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    to={`/learning-paths/${lp._id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-foreground hover:bg-surface-muted transition-all"
                  >
                    <ExternalLink className="size-3.5" />
                    Preview
                  </Link>

                  <Button variant="secondary" size="sm" onClick={() => openEdit(lp)}>
                    <Pencil className="size-3.5" /> Edit
                  </Button>

                  <Button
                    variant="secondary"
                    size="sm"
                    loading={togglePublishMutation.isPending}
                    onClick={() => togglePublishMutation.mutate(lp._id)}
                  >
                    {lp.isPublished ? (
                      <>
                        <EyeOff className="size-3.5" /> Unpublish
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="size-3.5 text-success" /> Publish
                      </>
                    )}
                  </Button>

                  <Button
                    variant="danger"
                    size="sm"
                    loading={deleteMutation.isPending}
                    onClick={() => {
                      if (window.confirm(`Are you sure you want to delete "${lp.title}"?`)) {
                        deleteMutation.mutate(lp._id)
                      }
                    }}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-float">
            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="text-xl font-bold text-foreground">{editingId ? 'Edit Learning Path' : 'Create New Learning Path'}</h2>
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg p-1 text-muted hover:bg-surface-muted"
                >
                  ✕
                </button>
              </div>

              {errorMsg && (
                <div className="flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <Field
                label="Path Title"
                placeholder="e.g., Full-Stack TypeScript Mastery"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-foreground">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detailed curriculum overview and target learning outcomes..."
                  rows={3}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Field
                  label="Category"
                  placeholder="e.g. Web Development"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                />

                <Select
                  label="Level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value as 'beginner' | 'intermediate' | 'advanced')}
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </Select>
              </div>

              <Field
                label="Thumbnail Image URL (optional)"
                type="url"
                placeholder="https://example.com/path-banner.jpg"
                value={thumbnail}
                onChange={(e) => setThumbnail(e.target.value)}
              />

              {/* Course Selector */}
              <div className="space-y-2 pt-2">
                <label className="block text-sm font-medium text-foreground">
                  Select Courses for this Path ({selectedCourseIds.length} selected)
                </label>
                <p className="text-xs text-muted">
                  Choose courses to sequence into this learning path. Students will follow this order.
                </p>

                {pickerCourses.length === 0 ? (
                  <p className="text-xs text-muted italic">
                    No instructor courses found. You can add courses later.
                  </p>
                ) : (
                  <div className="max-h-48 overflow-y-auto space-y-1.5 rounded-xl border border-border p-2">
                    {pickerCourses.map((c) => {
                      const isSelected = selectedCourseIds.includes(c.id)
                      return (
                        <button
                          type="button"
                          key={c.id}
                          onClick={() => toggleCourseSelection(c.id)}
                          className={`flex w-full items-center justify-between rounded-lg p-2.5 text-left text-xs transition-colors ${
                            isSelected
                              ? 'bg-primary/10 border border-primary/30 text-primary-dark font-medium'
                              : 'hover:bg-surface-muted text-foreground'
                          }`}
                        >
                          <span className="truncate pr-2">{c.title}</span>
                          {isSelected && <CheckCircle2 className="size-4 shrink-0 text-primary" />}
                        </button>
                      )
                    })}
                  </div>
                )}

                {selectedCourseIds.length > 1 && (
                  <div className="space-y-1.5 pt-2">
                    <p className="text-xs font-medium text-foreground">Order students will follow</p>
                    <ol className="space-y-1 rounded-xl border border-border p-2">
                      {selectedCourseIds.map((id, index) => (
                        <li key={id} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs text-foreground">
                          <span className="truncate">
                            <span className="mr-2 font-semibold text-muted">{index + 1}.</span>
                            {titleOf(id)}
                          </span>
                          <span className="flex shrink-0 gap-1">
                            <button
                              type="button"
                              onClick={() => moveCourse(index, -1)}
                              disabled={index === 0}
                              aria-label={`Move ${titleOf(id)} up`}
                              className="rounded-md p-1 text-muted hover:bg-surface-muted disabled:opacity-30"
                            >
                              <ArrowUp className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveCourse(index, 1)}
                              disabled={index === selectedCourseIds.length - 1}
                              aria-label={`Move ${titleOf(id)} down`}
                              className="rounded-md p-1 text-muted hover:bg-surface-muted disabled:opacity-30"
                            >
                              <ArrowDown className="size-3.5" />
                            </button>
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <Button type="button" variant="secondary" onClick={resetForm}>
                  Cancel
                </Button>
                <Button type="submit" loading={saveMutation.isPending}>
                  <Sparkles className="size-4" /> {editingId ? 'Save Changes' : 'Create Path'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  )
}