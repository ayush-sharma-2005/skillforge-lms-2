import type { Lesson, Section } from '@/types'

export interface LessonGroup {
  /** null = lessons that are not in any chapter */
  section: Section | null
  lessons: Lesson[]
}

/**
 * Splits a flat, ordered lesson list into chapters.
 * - no chapters (or none of them has a visible lesson) -> one group, shown as a plain list
 * - empty chapters are skipped
 * - lessons without a chapter go last, in a group with section = null
 */
export function groupLessonsBySection(lessons: Lesson[], sections: Section[] | undefined): LessonGroup[] {
  if (!sections || sections.length === 0) return [{ section: null, lessons }]

  const sectionOf = new Map<string, string>()
  for (const section of sections) {
    for (const id of section.lessonIds) sectionOf.set(id, section._id)
  }

  const groups: LessonGroup[] = [...sections]
    .sort((a, b) => a.order - b.order)
    .map((section) => ({ section, lessons: lessons.filter((l) => sectionOf.get(l._id) === section._id) }))
    .filter((group) => group.lessons.length > 0)

  if (groups.length === 0) return [{ section: null, lessons }]

  const loose = lessons.filter((l) => !sectionOf.has(l._id))
  if (loose.length > 0) groups.push({ section: null, lessons: loose })

  return groups
}
