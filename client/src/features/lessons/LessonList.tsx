import { Link } from 'react-router-dom'
import { CheckCircle2, Circle, Lock, PlayCircle } from 'lucide-react'
import { cn } from '@/lib/cn'
import { formatDateTime, formatDuration } from '@/lib/format'
import { useCourseSections } from '@/features/courses/api'
import type { Lesson } from '@/types'
import { lessonHref } from './links'
import { groupLessonsBySection } from './sections'

interface LessonListProps {
  courseId: string
  lessons: Lesson[]
  completedIds: ReadonlySet<string>
  activeLessonId?: string
  lang?: string | null
  compact?: boolean
}

/**
 * Ordered lesson list with completed / locked / current states, grouped into chapters when the
 * instructor created any. Locked lessons are not links.
 */
export function LessonList({ courseId, lessons, completedIds, activeLessonId, lang, compact = false }: LessonListProps) {
  const sections = useCourseSections(courseId)
  const groups = groupLessonsBySection(lessons, sections.data)
  const hasChapters = groups.some((group) => group.section !== null)

  // Numbering continues across chapters (1, 2, 3 ...), so a lesson keeps one number.
  const firstNumber = groups.map((_, i) => groups.slice(0, i).reduce((sum, g) => sum + g.lessons.length, 0) + 1)

  return (
    <div className={cn(!compact && 'overflow-hidden rounded-2xl border border-border bg-surface')}>
      {groups.map((group, groupIndex) => {
        const heading = group.section ? group.section.title : 'More lessons'
        const doneCount = group.lessons.filter((l) => completedIds.has(l._id)).length

        return (
          <section key={group.section?._id ?? 'loose'} aria-label={hasChapters ? heading : undefined}>
            {hasChapters && (
              <h3 className="flex items-center justify-between gap-3 border-b border-border bg-surface-muted px-4 py-2.5 text-sm font-semibold text-foreground">
                <span>{heading}</span>
                <span className="text-xs font-normal text-muted">
                  {doneCount}/{group.lessons.length} done
                </span>
              </h3>
            )}
            <ol className="divide-y divide-border border-b border-border last:border-b-0">
              {group.lessons.map((lesson, lessonIndex) => {
                const number = (firstNumber[groupIndex] ?? 1) + lessonIndex
                const done = completedIds.has(lesson._id)
                const active = lesson._id === activeLessonId
                const Icon = lesson.isLocked ? Lock : done ? CheckCircle2 : active ? PlayCircle : Circle
                const status = lesson.isLocked ? 'locked' : done ? 'completed' : null

                const body = (
                  <>
                    <Icon
                      className={cn('mt-0.5 size-5 shrink-0', lesson.isLocked ? 'text-muted' : done ? 'text-success' : active ? 'text-primary' : 'text-border-strong')}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className={cn('block text-[0.95rem] font-medium leading-snug', lesson.isLocked ? 'text-muted' : 'text-foreground', active && 'font-semibold')}>
                        <span className="mr-1.5 text-muted">{number}.</span>
                        {lesson.title}
                        {status && <span className="sr-only"> ({status})</span>}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted">
                        {lesson.isLocked && lesson.availableAt ? `Unlocks ${formatDateTime(lesson.availableAt)}` : formatDuration(lesson.duration)}
                      </span>
                    </span>
                  </>
                )

                const rowClass = cn('flex items-start gap-3 px-4 py-3.5 transition-colors', active && 'bg-tan/20')

                return (
                  <li key={lesson._id}>
                    {lesson.isLocked ? (
                      <div className={cn(rowClass, 'cursor-not-allowed')} aria-disabled="true">
                        {body}
                      </div>
                    ) : (
                      <Link to={lessonHref(courseId, lesson._id, lang)} state={{ autoplay: true }} aria-current={active ? 'page' : undefined} className={cn(rowClass, 'hover:bg-surface-muted')}>
                        {body}
                      </Link>
                    )}
                  </li>
                )
              })}
            </ol>
          </section>
        )
      })}
    </div>
  )
}
