import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Select } from '@/components/ui/Select'
import { getErrorMessage } from '@/lib/api'
import { useCourseSections } from '@/features/courses/api'
import type { Lesson, Section } from '@/types'
import { assignLessonToSection, createSection, deleteSection, renameSection, reorderSections } from './sectionApi'

interface Props {
  courseId: string
  lessons: Lesson[]
  /** Open the "Add lesson" dialog. sectionId = chapter to put the new lesson in (null = no chapter). */
  onAddLesson: (sectionId: string | null) => void
}

function SectionRow({
  section,
  index,
  total,
  busy,
  onRename,
  onMove,
  onDelete,
  children,
}: {
  section: Section
  index: number
  total: number
  busy: boolean
  onRename: (title: string) => void
  onMove: (direction: -1 | 1) => void
  onDelete: () => void
  children?: React.ReactNode
}) {
  const [title, setTitle] = useState(section.title)
  const changed = title.trim() !== section.title && title.trim().length >= 2

  return (
    <li className="p-3">
      <div className="flex flex-wrap items-center gap-2">
      <span className="flex size-7 items-center justify-center rounded-lg bg-surface-muted text-xs font-bold text-foreground">{index + 1}</span>
      <input
        aria-label={`Chapter ${index + 1} title`}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={100}
        className="min-w-[10rem] flex-1 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-foreground focus:border-border-strong focus:outline-none"
      />
      <Button size="sm" variant="secondary" disabled={!changed || busy} onClick={() => onRename(title.trim())}>
        Save name
      </Button>
      <Button size="sm" variant="ghost" aria-label={`Move chapter ${index + 1} up`} disabled={index === 0 || busy} onClick={() => onMove(-1)}>
        <ChevronUp className="size-4" aria-hidden="true" />
      </Button>
      <Button size="sm" variant="ghost" aria-label={`Move chapter ${index + 1} down`} disabled={index === total - 1 || busy} onClick={() => onMove(1)}>
        <ChevronDown className="size-4" aria-hidden="true" />
      </Button>
      <Button size="sm" variant="ghost" aria-label={`Delete chapter ${index + 1}`} disabled={busy} onClick={onDelete}>
        <Trash2 className="size-4 text-danger" aria-hidden="true" />
      </Button>
      </div>
      {children}
    </li>
  )
}

/** Instructor tool: create chapters, rename / reorder / delete them, and put lessons inside them. */
export function SectionsPanel({ courseId, lessons, onAddLesson }: Props) {
  const queryClient = useQueryClient()
  const { data: sections = [] } = useCourseSections(courseId)
  const [newTitle, setNewTitle] = useState('')

  const sorted = [...sections].sort((a, b) => a.order - b.order)
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['sections', courseId] })
  const onError = (error: unknown) => toast.error(getErrorMessage(error))

  const add = useMutation({
    mutationFn: () => createSection(courseId, newTitle.trim()),
    onSuccess: async () => {
      setNewTitle('')
      toast.success('Chapter added')
      await refresh()
    },
    onError,
  })

  const rename = useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) => renameSection(id, title),
    onSuccess: async () => {
      toast.success('Chapter renamed')
      await refresh()
    },
    onError,
  })

  const remove = useMutation({
    mutationFn: (id: string) => deleteSection(id),
    onSuccess: async () => {
      toast.success('Chapter deleted. Its lessons are still in the course.')
      await refresh()
    },
    onError,
  })

  const reorder = useMutation({
    mutationFn: (ids: string[]) => reorderSections(courseId, ids),
    onSuccess: refresh,
    onError,
  })

  const assign = useMutation({
    mutationFn: ({ lessonId, sectionId }: { lessonId: string; sectionId: string | null }) => assignLessonToSection(lessonId, sectionId),
    onSuccess: refresh,
    onError,
  })

  const busy = add.isPending || rename.isPending || remove.isPending || reorder.isPending || assign.isPending

  const move = (index: number, direction: -1 | 1) => {
    const ids = sorted.map((s) => s._id)
    const target = index + direction
    const current = ids[index]
    const other = ids[target]
    if (current === undefined || other === undefined) return
    ids[index] = other
    ids[target] = current
    reorder.mutate(ids)
  }

  const lessonsIn = (sectionId: string) => {
    const ids = sorted.find((s) => s._id === sectionId)?.lessonIds ?? []
    return lessons.filter((l) => ids.includes(l._id))
  }
  const unassigned = lessons.filter((l) => !sorted.some((s) => s.lessonIds.includes(l._id)))

  const renderLessons = (list: Lesson[]) =>
    list.length === 0 ? (
      <p className="mt-2 pl-9 text-sm text-muted">No lessons here yet.</p>
    ) : (
      <ul className="mt-2 divide-y divide-border rounded-xl border border-border sm:ml-9">
        {list.map((lesson) => (
          <li key={lesson._id} className="flex flex-wrap items-center justify-between gap-3 p-2.5">
            <span className="min-w-0 flex-1 text-sm text-foreground">{lesson.title}</span>
            <div className="w-full sm:w-56">
              <Select
                label={`Chapter for ${lesson.title}`}
                hideLabel
                value={chapterOf(lesson._id)}
                disabled={busy}
                onChange={(e) => assign.mutate({ lessonId: lesson._id, sectionId: e.target.value || null })}
              >
                <option value="">No chapter</option>
                {sorted.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.title}
                  </option>
                ))}
              </Select>
            </div>
          </li>
        ))}
      </ul>
    )

  const chapterOf = (lessonId: string) => sorted.find((s) => s.lessonIds.includes(lessonId))?._id ?? ''

  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle>Chapters</CardTitle>
        <p className="text-sm text-muted">Group your lessons into chapters. Students will see them under these headings.</p>
      </CardHeader>
      <CardContent className="space-y-5">
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (newTitle.trim().length >= 2) add.mutate()
          }}
        >
          <div className="min-w-[12rem] flex-1">
            <label htmlFor="new-chapter-title" className="mb-1 block text-sm font-medium text-foreground">
              New chapter name
            </label>
            <input
              id="new-chapter-title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              maxLength={100}
              placeholder="For example: Getting started"
              className="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-foreground focus:border-border-strong focus:outline-none"
            />
          </div>
          <Button type="submit" size="sm" disabled={busy || newTitle.trim().length < 2}>
            <Plus className="size-4" aria-hidden="true" /> Add chapter
          </Button>
        </form>

        {sorted.length === 0 ? (
          <p className="text-sm text-muted">No chapters yet. Without chapters, students see one simple list of lessons.</p>
        ) : (
          <>
            <ul className="divide-y divide-border rounded-xl border border-border">
              {sorted.map((section, index) => (
                <SectionRow
                  key={`${section._id}-${section.title}`}
                  section={section}
                  index={index}
                  total={sorted.length}
                  busy={busy}
                  onRename={(title) => rename.mutate({ id: section._id, title })}
                  onMove={(direction) => move(index, direction)}
                  onDelete={() => {
                    if (window.confirm(`Delete the chapter "${section.title}"? Its lessons will not be deleted.`)) remove.mutate(section._id)
                  }}
                >
                  {renderLessons(lessonsIn(section._id))}
                  <div className="mt-2 sm:ml-9">
                    <Button size="sm" variant="secondary" disabled={busy} onClick={() => onAddLesson(section._id)}>
                      <Plus className="size-4" aria-hidden="true" /> Add lesson to this chapter
                    </Button>
                  </div>
                </SectionRow>
              ))}
            </ul>

            {unassigned.length > 0 && (
              <div>
                <h4 className="mb-2 text-sm font-semibold text-foreground">Lessons not in any chapter</h4>
                {renderLessons(unassigned)}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
