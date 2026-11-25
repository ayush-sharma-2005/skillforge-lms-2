import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, Plus, ShieldCheck, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Checkbox } from '@/components/ui/Checkbox'
import { Badge, EmptyState, ErrorState, Progress, Skeleton } from '@/components/ui/Feedback'
import { Field } from '@/components/ui/Field'
import { Select } from '@/components/ui/Select'
import { getErrorMessage } from '@/lib/api'
import {
  fetchAccessibilityAudit,
  fetchContentLessons,
  updateLessonContent,
  type CaptionTrack,
  type ContentLesson,
  type DripType,
  type LessonContentUpdate,
} from './contentApi'

function isValidUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

/** ISO date -> value for <input type="datetime-local"> in the user's timezone. */
function toLocalInput(iso?: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const offsetMs = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16)
}

function AuditCard({ courseId }: { courseId: string }) {
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['content', 'audit', courseId],
    queryFn: () => fetchAccessibilityAudit(courseId),
  })

  if (isPending) return <Skeleton className="h-48 rounded-2xl" />
  if (isError) return <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />

  const compliant = data.compliance.status === 'compliant'
  const rows = [
    { label: 'Lessons with captions', value: data.metrics.captionsCoveragePercentage },
    { label: 'Lessons with transcripts', value: data.metrics.transcriptCoveragePercentage },
    { label: 'Lessons with audio description', value: data.metrics.audioDescriptionPercentage },
  ]

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Accessibility audit</CardTitle>
          <p className="mt-1 text-sm text-muted">Based on {data.totalLessons} published lessons. WCAG 2.1 AA needs 80% or more for captions and transcripts.</p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-bold text-foreground">{data.compliance.overallScore}</p>
          <p className="text-xs text-muted">score</p>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <Badge tone={compliant ? 'success' : 'warning'}>
          <ShieldCheck className="mr-1 size-3.5" aria-hidden="true" />
          {data.compliance.wcagLevel}
        </Badge>
        {rows.map((row) => (
          <div key={row.label}>
            <div className="mb-1 flex justify-between text-sm">
              <span className="text-foreground">{row.label}</span>
              <span className="text-muted">{row.value}%</span>
            </div>
            <Progress value={row.value} label={row.label} />
          </div>
        ))}
        {!data.metrics.hasThumbnailAltMetadata && (
          <p className="text-sm text-muted">This course has no thumbnail image yet.</p>
        )}
      </CardContent>
    </Card>
  )
}

function LessonEditor({ lesson, courseId }: { lesson: ContentLesson; courseId: string }) {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [transcript, setTranscript] = useState(lesson.transcript ?? '')
  const [audioUrl, setAudioUrl] = useState(lesson.audioDescriptionUrl ?? '')
  const [captions, setCaptions] = useState<CaptionTrack[]>(
    (lesson.captions ?? []).map((c) => ({ language: c.language, label: c.label, url: c.url, isDefault: Boolean(c.isDefault) })),
  )
  const [dripType, setDripType] = useState<DripType>(lesson.dripType ?? 'none')
  const [unlockDate, setUnlockDate] = useState(toLocalInput(lesson.unlockDate))
  const [unlockDays, setUnlockDays] = useState(lesson.unlockAfterDays != null ? String(lesson.unlockAfterDays) : '')

  const save = useMutation({
    mutationFn: (body: LessonContentUpdate) => updateLessonContent(lesson._id, body),
    onSuccess: () => {
      toast.success(`Saved "${lesson.title}"`)
      void queryClient.invalidateQueries({ queryKey: ['content', 'audit', courseId] })
      void queryClient.invalidateQueries({ queryKey: ['content', 'lessons', courseId] })
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })

  const updateCaption = (index: number, patch: Partial<CaptionTrack>) =>
    setCaptions((list) => list.map((c, i) => (i === index ? { ...c, ...patch } : c)))

  const onSave = () => {
    const filled = captions.filter((c) => c.language.trim() || c.label.trim() || c.url.trim())
    for (const c of filled) {
      if (c.language.trim().length < 2 || !c.label.trim() || !isValidUrl(c.url.trim())) {
        toast.error('Each caption needs a language code (like en), a label and a full link.')
        return
      }
    }
    if (audioUrl.trim() && !isValidUrl(audioUrl.trim())) {
      toast.error('The audio description link must start with https://')
      return
    }

    const body: LessonContentUpdate = {
      transcript: transcript.trim(),
      captions: filled.map((c) => ({
        language: c.language.trim(),
        label: c.label.trim(),
        url: c.url.trim(),
        isDefault: Boolean(c.isDefault),
      })),
      dripType,
    }
    if (audioUrl.trim()) body.audioDescriptionUrl = audioUrl.trim()

    if (dripType === 'date') {
      if (!unlockDate) {
        toast.error('Pick the date and time when this lesson unlocks.')
        return
      }
      body.unlockDate = new Date(unlockDate).toISOString()
    }
    if (dripType === 'enrollment_days') {
      const days = Number(unlockDays)
      if (unlockDays === '' || !Number.isInteger(days) || days < 0) {
        toast.error('Enter the number of days after enrollment (a whole number).')
        return
      }
      body.unlockAfterDays = days
    }

    save.mutate(body)
  }

  const hasCaptions = (lesson.captions ?? []).length > 0
  const hasTranscript = Boolean(lesson.transcript)

  return (
    <Card>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 rounded-2xl px-6 py-4 text-left"
      >
        <span className="min-w-0">
          <span className="block truncate font-semibold text-foreground">
            {lesson.order}. {lesson.title}
          </span>
          <span className="mt-1 flex flex-wrap gap-2">
            <Badge tone={hasCaptions ? 'success' : 'warning'}>{hasCaptions ? 'Captions' : 'No captions'}</Badge>
            <Badge tone={hasTranscript ? 'success' : 'warning'}>{hasTranscript ? 'Transcript' : 'No transcript'}</Badge>
            {lesson.dripType && lesson.dripType !== 'none' && <Badge tone="brand">Scheduled</Badge>}
          </span>
        </span>
        <ChevronDown className={`size-5 shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <CardContent className="space-y-6 border-t border-border">
          <div>
            <label htmlFor={`tr-${lesson._id}`} className="mb-2 block text-sm font-semibold text-foreground">
              Transcript
            </label>
            <textarea
              id={`tr-${lesson._id}`}
              rows={5}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              className="w-full rounded-xl border border-border-strong bg-surface p-3 text-foreground focus:border-ring focus:outline-none focus:ring-4 focus:ring-ring/20"
              placeholder="Paste the full text of what is said in the video"
            />
          </div>

          <Field
            label="Audio description link (optional)"
            value={audioUrl}
            onChange={(e) => setAudioUrl(e.target.value)}
            placeholder="https://..."
            hint="Once saved, this link can be replaced but not cleared."
          />

          <div className="space-y-3">
            <p className="text-sm font-semibold text-foreground">Captions</p>
            {captions.length === 0 && <p className="text-sm text-muted">No caption files yet.</p>}
            {captions.map((c, i) => (
              <div key={i} className="grid gap-3 rounded-xl border border-border p-3 md:grid-cols-[100px_1fr_2fr_auto_auto] md:items-end">
                <Field label="Language" value={c.language} onChange={(e) => updateCaption(i, { language: e.target.value })} placeholder="en" maxLength={10} />
                <Field label="Label" value={c.label} onChange={(e) => updateCaption(i, { label: e.target.value })} placeholder="English" maxLength={50} />
                <Field label="File link (.vtt)" value={c.url} onChange={(e) => updateCaption(i, { url: e.target.value })} placeholder="https://..." />
                <Checkbox label="Default" checked={Boolean(c.isDefault)} onChange={(e) => updateCaption(i, { isDefault: e.target.checked })} />
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  aria-label="Remove caption"
                  onClick={() => setCaptions((list) => list.filter((_, idx) => idx !== i))}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setCaptions((list) => [...list, { language: '', label: '', url: '', isDefault: list.length === 0 }])}
            >
              <Plus className="size-4" aria-hidden="true" /> Add caption
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Select label="Release schedule (drip)" value={dripType} onChange={(e) => setDripType(e.target.value as DripType)}>
              <option value="none">Available immediately</option>
              <option value="date">On a specific date</option>
              <option value="enrollment_days">Days after a student enrolls</option>
            </Select>
            {dripType === 'date' && (
              <Field label="Unlocks on" type="datetime-local" value={unlockDate} onChange={(e) => setUnlockDate(e.target.value)} />
            )}
            {dripType === 'enrollment_days' && (
              <Field
                label="Days after enrollment"
                type="number"
                min="0"
                step="1"
                value={unlockDays}
                onChange={(e) => setUnlockDays(e.target.value)}
              />
            )}
          </div>

          <Button onClick={onSave} loading={save.isPending}>
            Save lesson
          </Button>
        </CardContent>
      )}
    </Card>
  )
}

export function AccessibilityPanel({ courseId }: { courseId: string }) {
  const lessonsQuery = useQuery({
    queryKey: ['content', 'lessons', courseId],
    queryFn: () => fetchContentLessons(courseId),
  })

  return (
    <div className="space-y-6">
      <AuditCard courseId={courseId} />

      <div>
        <h2 className="text-lg font-semibold text-foreground">Lessons</h2>
        <p className="mt-1 text-sm text-muted">Only published lessons are listed here.</p>
      </div>

      {lessonsQuery.isPending && <Skeleton className="h-40 rounded-2xl" />}
      {lessonsQuery.isError && (
        <ErrorState message={getErrorMessage(lessonsQuery.error)} onRetry={() => void lessonsQuery.refetch()} />
      )}
      {lessonsQuery.data && lessonsQuery.data.length === 0 && (
        <EmptyState
          icon={<ShieldCheck className="size-7" />}
          title="No published lessons"
          description="Publish a lesson in the course builder to add captions, transcripts and a release schedule."
        />
      )}

      <div className="space-y-3">
        {lessonsQuery.data?.map((lesson) => (
          <LessonEditor key={lesson._id} lesson={lesson} courseId={courseId} />
        ))}
      </div>
    </div>
  )
}