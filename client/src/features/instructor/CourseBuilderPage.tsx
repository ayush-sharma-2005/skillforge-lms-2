import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  CheckCircle2,
  GitCommit,
  GitCompare,
  Plus,
  Save,
  Trash2,
  Eye,
  EyeOff,
  Clock,
  Layers,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { Button } from '@/components/ui/Button'
import { Tabs } from '@/components/ui/Tabs'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/api'
import { formatDate } from '@/lib/format'
import {
  createCourse,
  fetchOwnCourse,
  updateCourse,
  toggleCoursePublish,
  fetchCourseVersions,
  createCourseVersion,
  compareCourseVersions,
  createLesson,
  deleteLesson,
  toggleLessonPublish,
} from './api'
import type { Course, CourseLevel, Lesson } from '@/types'
import type { VersionDiffReport } from './types'
import { VideoUploadField } from './VideoUploadField'
import { SectionsPanel } from './SectionsPanel'
import { assignLessonToSection } from './sectionApi'
import { useCourseLessons, useCourseSections } from '@/features/courses/api'

export function CourseBuilderPage() {
  const { courseId } = useParams<{ courseId: string }>()
  const isEditing = Boolean(courseId && courseId !== 'new')
  const { data: course, isLoading } = useQuery({
    queryKey: ['instructor', 'own-course', courseId],
    queryFn: () => fetchOwnCourse(courseId as string),
    enabled: isEditing,
  })

  if (isEditing && isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    )
  }

  return <CourseBuilderForm key={course?._id || 'new'} initialCourse={course} courseId={courseId} />
}

function CourseBuilderForm({ initialCourse, courseId }: { initialCourse?: Course | null; courseId?: string }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isEditing = Boolean(initialCourse && courseId && courseId !== 'new')

  // Form states initialized directly from initialCourse
  const [title, setTitle] = useState(initialCourse?.title || '')
  const [shortDescription, setShortDescription] = useState(initialCourse?.shortDescription || '')
  const [description, setDescription] = useState(initialCourse?.description || '')
  const [category, setCategory] = useState(initialCourse?.category || 'Web Development')
  const [level, setLevel] = useState<CourseLevel>(initialCourse?.level || 'beginner')
  const [price, setPrice] = useState(initialCourse?.price || 49)
  const [thumbnail, setThumbnail] = useState(initialCourse?.thumbnail || '')
  const [savedSuccess, setSavedSuccess] = useState(false)

  // Lesson modal state
  const [showLessonModal, setShowLessonModal] = useState(false)
  const [lessonSectionId, setLessonSectionId] = useState<string | null>(null)
  const [newLessonTitle, setNewLessonTitle] = useState('')
  const [newLessonDesc, setNewLessonDesc] = useState('')
  const [newLessonDuration, setNewLessonDuration] = useState(600)
  const [newLessonVideoUrl, setNewLessonVideoUrl] = useState('')

  // Version modal & diff states
  const [showVersionModal, setShowVersionModal] = useState(false)
  const [newVersionTag, setNewVersionTag] = useState('')
  const [newVersionChangelog, setNewVersionChangelog] = useState('')
  const [compareV1, setCompareV1] = useState('')
  const [compareV2, setCompareV2] = useState('')
  const [diffReport, setDiffReport] = useState<VersionDiffReport | null>(null)
  const [diffLoading, setDiffLoading] = useState(false)

  // Fetch lessons
  const { data: lessons = [], isLoading: isLessonsLoading } = useCourseLessons(isEditing ? courseId : undefined, true)

  // Fetch versions
  const { data: versionsData, isLoading: isVersionsLoading } = useQuery({
    queryKey: ['course-versions', courseId],
    queryFn: () => (courseId ? fetchCourseVersions(courseId) : Promise.resolve({ versions: [] })),
    enabled: isEditing,
  })

  const versions = versionsData?.versions ?? []

  const { data: sections = [] } = useCourseSections(isEditing ? courseId : undefined)
  const lessonSectionTitle = sections.find((sec) => sec._id === lessonSectionId)?.title

  const openAddLesson = (sectionId: string | null = null) => {
    setLessonSectionId(sectionId)
    setShowLessonModal(true)
  }

  // Mutations
  const saveCourseMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        title,
        shortDescription,
        description,
        category,
        level,
        price: Number(price),
        thumbnail,
        language: 'en',
      }
      if (isEditing && courseId) {
        return updateCourse(courseId, payload)
      } else {
        return createCourse(payload)
      }
    },
    onSuccess: (res) => {
      setSavedSuccess(true)
      setTimeout(() => setSavedSuccess(false), 3000)
      if (!isEditing) {
        const newCourseId = res.course._id
        queryClient.invalidateQueries({ queryKey: ['instructor', 'dashboard'] })
        toast.success('Course created successfully')
        navigate(`/instructor/courses/${newCourseId}/builder`, { replace: true })
      } else {
        queryClient.invalidateQueries({ queryKey: ['instructor', 'own-course', courseId] })
      }
    },
  })

  const togglePublishMutation = useMutation({
    mutationFn: () => {
      if (!courseId) throw new Error('No course ID')
      return toggleCoursePublish(courseId)
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['instructor', 'own-course', courseId] })
      queryClient.invalidateQueries({ queryKey: ['courses'] })
      queryClient.invalidateQueries({ queryKey: ['instructor', 'dashboard'] })
      toast.success(res.course.isPublished ? 'Course published. It is now in the catalog.' : 'Course unpublished. It is now a draft.')
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })

  const addLessonMutation = useMutation({
    mutationFn: async () => {
      if (!courseId) throw new Error('No course ID')
      return createLesson(courseId, {
        title: newLessonTitle,
        description: newLessonDesc,
        duration: Number(newLessonDuration),
        videoUrl: newLessonVideoUrl || undefined,
        order: Math.max(0, ...lessons.map((l) => l.order ?? 0)) + 1,
        isPublished: true,
      })
    },
    onSuccess: async (res) => {
      // Put the new lesson inside the chosen chapter (if any)
      if (lessonSectionId) {
        try {
          await assignLessonToSection(res.lesson._id, lessonSectionId)
        } catch (error) {
          toast.error(`Lesson added, but it could not be put in the chapter: ${getErrorMessage(error)}`)
        }
      }
      queryClient.invalidateQueries({ queryKey: ['sections', courseId] })
      toast.success('Lesson added')
      setShowLessonModal(false)
      setLessonSectionId(null)
      setNewLessonTitle('')
      setNewLessonDesc('')
      setNewLessonVideoUrl('')
      queryClient.invalidateQueries({ queryKey: ['lessons', courseId] })
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })

  const deleteLessonMutation = useMutation({
    mutationFn: (lessonId: string) => deleteLesson(lessonId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lessons', courseId] })
    },
  })

  const toggleLessonMutation = useMutation({
    mutationFn: (lessonId: string) => toggleLessonPublish(lessonId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lessons', courseId] })
    },
  })

  const createVersionMutation = useMutation({
    mutationFn: async () => {
      if (!courseId) throw new Error('No course ID')
      return createCourseVersion(courseId, {
        version: newVersionTag,
        changelog: newVersionChangelog,
      })
    },
    onSuccess: () => {
      setShowVersionModal(false)
      setNewVersionTag('')
      setNewVersionChangelog('')
      queryClient.invalidateQueries({ queryKey: ['course-versions', courseId] })
    },
  })

  const handleRunDiff = async () => {
    if (!compareV1 || !compareV2) return
    setDiffLoading(true)
    try {
      const report = await compareCourseVersions(compareV1, compareV2)
      setDiffReport(report)
    } catch {
      setDiffReport(null)
    } finally {
      setDiffLoading(false)
    }
  }

  // Define tab items
  const tabItems = [
    {
      id: 'info',
      label: 'Course Information',
      content: (
        <Card className="mt-4">
          <CardHeader>
            <CardTitle>Course Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Course Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Modern Full-Stack Development with TypeScript"
                className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground focus:border-border-strong focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Short Summary</label>
              <input
                type="text"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="A concise, punchy description shown on catalog cards"
                className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground focus:border-border-strong focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Full Description</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Comprehensive syllabus overview, target audience, and course objectives…"
                className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground focus:border-border-strong focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground focus:border-border-strong focus:outline-none"
                >
                  <option value="Web Development">Web Development</option>
                  <option value="Data Science">Data Science</option>
                  <option value="Cloud & DevOps">Cloud & DevOps</option>
                  <option value="Cybersecurity">Cybersecurity</option>
                  <option value="Mobile Development">Mobile Development</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Skill Level</label>
                <select
                  value={level}
                  onChange={(e) => setLevel(e.target.value as CourseLevel)}
                  className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground focus:border-border-strong focus:outline-none"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Price (USD $)</label>
                <input
                  type="number"
                  min="0"
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground focus:border-border-strong focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Thumbnail Image URL</label>
              <input
                type="text"
                value={thumbnail}
                onChange={(e) => setThumbnail(e.target.value)}
                placeholder="https://example.com/banner.jpg"
                className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground focus:border-border-strong focus:outline-none"
              />
            </div>
          </CardContent>
        </Card>
      ),
    },
    ...(isEditing
      ? [
          {
            id: 'lessons',
            label: `Curriculum (${lessons.length})`,
            content: (
              <>
              {courseId && <SectionsPanel courseId={courseId} lessons={lessons} onAddLesson={openAddLesson} />}
              <Card className="mt-4">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Course Lessons</CardTitle>
                    <p className="text-sm text-muted">Manage sequenced lessons in this course</p>
                  </div>
                  <Button size="sm" onClick={() => openAddLesson(null)}>
                    <Plus className="size-4" /> Add Lesson
                  </Button>
                </CardHeader>

                <CardContent>
                  {isLessonsLoading ? (
                    <div className="space-y-3">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <Skeleton key={i} className="h-16 w-full" />
                      ))}
                    </div>
                  ) : lessons.length === 0 ? (
                    <EmptyState
                      icon={<Layers className="size-8" />}
                      title="No lessons created yet"
                      description="Add your first video lesson or reading assignment."
                      action={
                        <Button size="sm" onClick={() => openAddLesson(null)}>
                          <Plus className="size-4" /> Add Lesson
                        </Button>
                      }
                    />
                  ) : (
                    <div className="divide-y divide-border rounded-xl border border-border">
                      {lessons.map((lesson: Lesson, idx: number) => (
                        <div
                          key={lesson._id}
                          className="flex flex-wrap items-center justify-between gap-4 p-4 transition-colors hover:bg-surface-muted/40"
                        >
                          <div className="flex items-center gap-3">
                            <span className="flex size-7 items-center justify-center rounded-lg bg-surface-muted text-xs font-bold text-foreground">
                              {idx + 1}
                            </span>
                            <div>
                              <h4 className="font-semibold text-foreground">{lesson.title}</h4>
                              <div className="flex items-center gap-3 text-xs text-muted mt-0.5">
                                <span className="flex items-center gap-1">
                                  <Clock className="size-3" /> {Math.round(lesson.duration / 60)} mins
                                </span>
                                {lesson.isLocked ? (
                                  <Badge tone="warning">Drip Locked</Badge>
                                ) : (
                                  <Badge tone="success">Available</Badge>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleLessonMutation.mutate(lesson._id)}
                              title="Toggle Visibility"
                            >
                              {lesson.isLocked ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => {
                                if (window.confirm(`Delete lesson "${lesson.title}"?`)) {
                                  deleteLessonMutation.mutate(lesson._id)
                                }
                              }}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
              </>
            ),
          },
          {
            id: 'versions',
            label: `Versions & Diff (${versions.length})`,
            content: (
              <Card className="mt-4">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Course Version Snapshots</CardTitle>
                    <p className="text-sm text-muted">Create immutable release snapshots and inspect diffs</p>
                  </div>
                  <Button size="sm" onClick={() => setShowVersionModal(true)}>
                    <GitCommit className="size-4" /> Snapshot Version
                  </Button>
                </CardHeader>

                <CardContent className="space-y-6">
                  {isVersionsLoading ? (
                    <Skeleton className="h-40 w-full" />
                  ) : versions.length === 0 ? (
                    <EmptyState
                      icon={<GitCommit className="size-8" />}
                      title="No versions snapshotted yet"
                      description="Snapshot a version when you publish a major milestone or syllabus update."
                      action={
                        <Button size="sm" onClick={() => setShowVersionModal(true)}>
                          <GitCommit className="size-4" /> Create First Version
                        </Button>
                      }
                    />
                  ) : (
                    <>
                      {/* Version History Table */}
                      <div className="divide-y divide-border rounded-xl border border-border overflow-hidden">
                        {versions.map((v) => (
                          <div key={v.id} className="flex items-center justify-between p-4">
                            <div className="flex items-center gap-3">
                              <span className="rounded-lg bg-primary/10 px-2.5 py-1 font-mono text-sm font-bold text-primary">
                                {v.version}
                              </span>
                              <div>
                                <p className="text-sm font-medium text-foreground">{v.changelog}</p>
                                <p className="text-xs text-muted">
                                  Released {formatDate(v.createdAt)} by {v.createdBy?.name || 'Instructor'}
                                </p>
                              </div>
                            </div>
                            {v.isCurrent && <Badge tone="success">Current Release</Badge>}
                          </div>
                        ))}
                      </div>

                      {/* Compare Versions Selector */}
                      {versions.length >= 2 && (
                        <div className="rounded-xl border border-border bg-surface-muted/30 p-5 space-y-4">
                          <div className="flex items-center gap-2">
                            <GitCompare className="size-5 text-primary" />
                            <h3 className="font-semibold text-foreground">Compare Version Diff</h3>
                          </div>

                          <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                              <label className="block text-xs font-medium text-muted mb-1">Base Version (From)</label>
                              <select
                                value={compareV1}
                                onChange={(e) => setCompareV1(e.target.value)}
                                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none"
                              >
                                <option value="">Select version…</option>
                                {versions.map((v) => (
                                  <option key={v.id} value={v.id}>
                                    {v.version} ({formatDate(v.createdAt)})
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-xs font-medium text-muted mb-1">Target Version (To)</label>
                              <select
                                value={compareV2}
                                onChange={(e) => setCompareV2(e.target.value)}
                                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none"
                              >
                                <option value="">Select version…</option>
                                {versions.map((v) => (
                                  <option key={v.id} value={v.id}>
                                    {v.version} ({formatDate(v.createdAt)})
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <Button
                            size="sm"
                            onClick={() => void handleRunDiff()}
                            disabled={!compareV1 || !compareV2 || compareV1 === compareV2 || diffLoading}
                          >
                            <GitCompare className="size-4" />
                            {diffLoading ? 'Analyzing diff…' : 'Generate Diff Report'}
                          </Button>

                          {/* Diff Results Output */}
                          {diffReport && (
                            <div className="mt-4 rounded-xl border border-border bg-surface p-5 space-y-4">
                              <div className="flex items-center justify-between border-b border-border pb-3">
                                <h4 className="font-bold text-foreground">
                                  Changes from {diffReport.fromVersion.version} → {diffReport.toVersion.version}
                                </h4>
                                <div className="flex gap-2">
                                  <Badge tone="success">+{diffReport.diff.addedLessonsCount} added</Badge>
                                  <Badge tone="danger">-{diffReport.diff.removedLessonsCount} removed</Badge>
                                  <Badge tone="warning">~{diffReport.diff.modifiedLessonsCount} changed</Badge>
                                </div>
                              </div>

                              {/* Metadata Changes */}
                              {Object.keys(diffReport.diff.metadataChanges).length > 0 && (
                                <div>
                                  <h5 className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">
                                    Course Metadata Changes
                                  </h5>
                                  <div className="space-y-1.5 text-sm">
                                    {Object.entries(diffReport.diff.metadataChanges).map(([key, change]) => (
                                      <div key={key} className="flex items-center gap-2">
                                        <span className="font-medium text-foreground capitalize">{key}:</span>
                                        <span className="text-danger line-through">{String(change.from)}</span>
                                        <span className="text-muted">→</span>
                                        <span className="text-success font-semibold">{String(change.to)}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Added Lessons */}
                              {diffReport.diff.addedLessons.length > 0 && (
                                <div>
                                  <h5 className="text-xs font-semibold text-success uppercase tracking-wider mb-1">
                                    Added Lessons
                                  </h5>
                                  <ul className="list-disc pl-5 text-sm text-foreground space-y-1">
                                    {diffReport.diff.addedLessons.map((l) => (
                                      <li key={l.lessonId}>{l.title}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {/* Modified Lessons */}
                              {diffReport.diff.modifiedLessons.length > 0 && (
                                <div>
                                  <h5 className="text-xs font-semibold text-warning uppercase tracking-wider mb-1">
                                    Modified Lessons
                                  </h5>
                                  <div className="space-y-2 text-sm text-foreground">
                                    {diffReport.diff.modifiedLessons.map((m) => (
                                      <div key={String(m.lessonId)} className="rounded-lg bg-surface-muted p-2">
                                        <span className="font-semibold">{m.title}</span>
                                        <div className="text-xs text-muted mt-1">
                                          {Object.entries(m.changes).map(([k, val]) => (
                                            <div key={k}>
                                              {k}: {String(val.from)} → {String(val.to)}
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            ),
          },
        ]
      : []),
  ]

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/instructor/courses"
            className="flex size-9 items-center justify-center rounded-xl border border-border bg-surface text-muted hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {isEditing ? `Edit: ${title || 'Course'}` : 'Create New Course'}
            </h1>
            <p className="text-sm text-muted">Author curriculum, lessons, and track version changelogs</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {savedSuccess && (
            <span className="flex items-center gap-1.5 text-sm font-medium text-success">
              <CheckCircle2 className="size-4" /> Changes saved
            </span>
          )}
          {isEditing && (
            <Badge tone={initialCourse?.isPublished ? 'success' : 'warning'}>
              {initialCourse?.isPublished ? 'Published' : 'Draft'}
            </Badge>
          )}
          {isEditing && (
            <Button
              variant="secondary"
              onClick={() => togglePublishMutation.mutate()}
              disabled={togglePublishMutation.isPending}
            >
              {togglePublishMutation.isPending ? 'Updating…' : initialCourse?.isPublished ? 'Unpublish Course' : 'Publish Course'}
            </Button>
          )}
          <Button
            onClick={() => saveCourseMutation.mutate()}
            disabled={saveCourseMutation.isPending || !title.trim()}
          >
            <Save className="size-4" />
            {saveCourseMutation.isPending ? 'Saving…' : isEditing ? 'Save Changes' : 'Create Course'}
          </Button>
        </div>
      </div>

      {saveCourseMutation.isError && (
        <ErrorState message={getErrorMessage(saveCourseMutation.error)} />
      )}

      {/* Accessible Tabs */}
      <Tabs items={tabItems} label="Course Builder Navigation" />

      {/* Add Lesson Modal */}
      {showLessonModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-lg shadow-float">
            <CardHeader>
              <CardTitle>Add New Lesson</CardTitle>
              {lessonSectionTitle && <p className="text-sm text-muted">Chapter: {lessonSectionTitle}</p>}
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Title</label>
                <input
                  type="text"
                  value={newLessonTitle}
                  onChange={(e) => setNewLessonTitle(e.target.value)}
                  placeholder="e.g. Introduction to React Hooks"
                  className="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-foreground focus:border-border-strong focus:outline-none"
                />
              </div>
              <VideoUploadField
                value={newLessonVideoUrl}
                onChange={setNewLessonVideoUrl}
                onDuration={setNewLessonDuration}
              />
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Duration (Seconds)</label>
                <input
                  type="number"
                  value={newLessonDuration}
                  onChange={(e) => setNewLessonDuration(Number(e.target.value))}
                  className="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-foreground focus:border-border-strong focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Lesson Notes / Overview</label>
                <textarea
                  rows={3}
                  value={newLessonDesc}
                  onChange={(e) => setNewLessonDesc(e.target.value)}
                  placeholder="Overview of topics covered in this lesson…"
                  className="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-foreground focus:border-border-strong focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <Button variant="secondary" onClick={() => { setShowLessonModal(false); setLessonSectionId(null) }}>
                  Cancel
                </Button>
                <Button
                  onClick={() => addLessonMutation.mutate()}
                  disabled={addLessonMutation.isPending || !newLessonTitle.trim()}
                >
                  {addLessonMutation.isPending ? 'Adding…' : 'Add Lesson'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Snapshot Version Modal */}
      {showVersionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-lg shadow-float">
            <CardHeader>
              <CardTitle>Create Version Snapshot</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Version Identifier</label>
                <input
                  type="text"
                  value={newVersionTag}
                  onChange={(e) => setNewVersionTag(e.target.value)}
                  placeholder="e.g. v1.1.0"
                  className="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-foreground focus:border-border-strong focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Changelog Summary</label>
                <textarea
                  rows={3}
                  value={newVersionChangelog}
                  onChange={(e) => setNewVersionChangelog(e.target.value)}
                  placeholder="e.g. Added 3 new chapters on Next.js 15, updated React 19 exercises…"
                  className="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-foreground focus:border-border-strong focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <Button variant="secondary" onClick={() => setShowVersionModal(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={() => createVersionMutation.mutate()}
                  disabled={createVersionMutation.isPending || !newVersionTag.trim() || !newVersionChangelog.trim()}
                >
                  {createVersionMutation.isPending ? 'Snapshoting…' : 'Create Snapshot'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
