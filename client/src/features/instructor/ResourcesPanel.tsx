import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, FileText, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Checkbox } from '@/components/ui/Checkbox'
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { Field } from '@/components/ui/Field'
import { Select } from '@/components/ui/Select'
import { getErrorMessage } from '@/lib/api'
import { formatDate } from '@/lib/format'
import {
  createResource,
  deleteResource,
  fetchContentLessons,
  fetchCourseResources,
  updateResource,
} from './contentApi'

const FILE_TYPES = ['pdf', 'docx', 'pptx', 'xlsx', 'zip', 'txt', 'png', 'jpg', 'mp4']

function formatBytes(bytes: number): string {
  if (!bytes) return 'Size unknown'
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function isValidUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export function ResourcesPanel({ courseId }: { courseId: string }) {
  const queryClient = useQueryClient()
  const resourcesKey = ['content', 'resources', courseId]

  const [title, setTitle] = useState('')
  const [fileUrl, setFileUrl] = useState('')
  const [fileType, setFileType] = useState('pdf')
  const [sizeMb, setSizeMb] = useState('')
  const [description, setDescription] = useState('')
  const [lessonId, setLessonId] = useState('')
  const [isDownloadable, setIsDownloadable] = useState(true)
  const [errors, setErrors] = useState<{ title?: string; fileUrl?: string }>({})

  const resourcesQuery = useQuery({ queryKey: resourcesKey, queryFn: () => fetchCourseResources(courseId) })
  const lessonsQuery = useQuery({
    queryKey: ['content', 'lessons', courseId],
    queryFn: () => fetchContentLessons(courseId),
  })

  const refresh = () => void queryClient.invalidateQueries({ queryKey: resourcesKey })

  const add = useMutation({
    mutationFn: () =>
      createResource({
        courseId,
        lessonId: lessonId || undefined,
        title: title.trim(),
        description: description.trim() || undefined,
        fileUrl: fileUrl.trim(),
        fileSize: sizeMb ? Math.round(Number(sizeMb) * 1024 * 1024) : 0,
        fileType,
        isDownloadable,
      }),
    onSuccess: () => {
      toast.success('Resource added')
      setTitle('')
      setFileUrl('')
      setSizeMb('')
      setDescription('')
      setLessonId('')
      refresh()
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })

  const toggle = useMutation({
    mutationFn: (vars: { id: string; isDownloadable: boolean }) =>
      updateResource(vars.id, { isDownloadable: vars.isDownloadable }),
    onSuccess: refresh,
    onError: (error) => toast.error(getErrorMessage(error)),
  })

  const remove = useMutation({
    mutationFn: (id: string) => deleteResource(id),
    onSuccess: () => {
      toast.success('Resource deleted')
      refresh()
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    const next: { title?: string; fileUrl?: string } = {}
    if (title.trim().length < 2) next.title = 'Enter a title (at least 2 characters)'
    if (!isValidUrl(fileUrl.trim())) next.fileUrl = 'Enter a full link starting with https://'
    setErrors(next)
    if (Object.keys(next).length === 0) add.mutate()
  }

  const lessons = lessonsQuery.data ?? []

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Add a resource</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2" noValidate>
            <Field label="Title" value={title} onChange={(e) => setTitle(e.target.value)} error={errors.title} placeholder="Week 1 slides" />
            <Field
              label="File link"
              value={fileUrl}
              onChange={(e) => setFileUrl(e.target.value)}
              error={errors.fileUrl}
              hint="Link to the file (for example a Google Drive or cloud storage URL)"
              placeholder="https://..."
            />
            <Select label="File type" value={fileType} onChange={(e) => setFileType(e.target.value)}>
              {FILE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t.toUpperCase()}
                </option>
              ))}
            </Select>
            <Field
              label="Size in MB (optional)"
              type="number"
              min="0"
              step="0.1"
              value={sizeMb}
              onChange={(e) => setSizeMb(e.target.value)}
              placeholder="2.5"
            />
            <Select label="Attach to lesson (optional)" value={lessonId} onChange={(e) => setLessonId(e.target.value)}>
              <option value="">Whole course</option>
              {lessons.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.order}. {l.title}
                </option>
              ))}
            </Select>
            <Field
              label="Description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
              placeholder="What is in this file?"
            />
            <div className="md:col-span-2">
              <Checkbox
                label="Students can download this file for offline use"
                checked={isDownloadable}
                onChange={(e) => setIsDownloadable(e.target.checked)}
              />
            </div>
            <div className="md:col-span-2">
              <Button type="submit" loading={add.isPending}>
                Add resource
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {resourcesQuery.isPending && <Skeleton className="h-40 rounded-2xl" />}
      {resourcesQuery.isError && (
        <ErrorState message={getErrorMessage(resourcesQuery.error)} onRetry={() => void resourcesQuery.refetch()} />
      )}
      {resourcesQuery.data && resourcesQuery.data.length === 0 && (
        <EmptyState
          icon={<FileText className="size-7" />}
          title="No resources yet"
          description="Add slides, notes or code files above. Students can download them from the course."
        />
      )}

      <div className="space-y-3">
        {resourcesQuery.data?.map((r) => (
          <Card key={r._id}>
            <CardContent className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <a href={r.fileUrl} target="_blank" rel="noreferrer" className="font-semibold text-foreground hover:underline">
                  {r.title}
                </a>
                <p className="mt-0.5 text-sm text-muted">
                  {r.fileType.toUpperCase()} · {formatBytes(r.fileSize)} · {r.lesson?.title ?? 'Whole course'} · Added{' '}
                  {formatDate(r.createdAt)}
                </p>
                {r.description && <p className="mt-1 text-sm text-muted">{r.description}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex items-center gap-1 text-sm text-muted">
                  <Download className="size-4" aria-hidden="true" /> {r.downloadCount}
                </span>
                <Badge tone={r.isDownloadable ? 'success' : 'neutral'}>{r.isDownloadable ? 'Downloadable' : 'View only'}</Badge>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={toggle.isPending}
                  onClick={() => toggle.mutate({ id: r._id, isDownloadable: !r.isDownloadable })}
                >
                  {r.isDownloadable ? 'Disable download' : 'Enable download'}
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  disabled={remove.isPending}
                  aria-label={`Delete ${r.title}`}
                  onClick={() => {
                    if (window.confirm(`Delete "${r.title}"?`)) remove.mutate(r._id)
                  }}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}