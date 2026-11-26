import { describe, expect, it } from 'vitest'
import type { Lesson, Section } from '@/types'
import { groupLessonsBySection } from './sections'

const lesson = (id: string): Lesson => ({
  _id: id,
  course: 'c1',
  title: `Lesson ${id}`,
  description: '',
  videoUrl: null,
  duration: 60,
  order: 1,
  transcript: null,
  audioDescriptionUrl: null,
  captions: [],
  isLocked: false,
  availableAt: null,
})

const lessons = ['a', 'b', 'c', 'd'].map(lesson)

describe('groupLessonsBySection', () => {
  it('returns one plain group when there are no chapters', () => {
    expect(groupLessonsBySection(lessons, undefined)).toEqual([{ section: null, lessons }])
    expect(groupLessonsBySection(lessons, [])).toEqual([{ section: null, lessons }])
  })

  it('groups by chapter in chapter order, keeping lesson order, and puts loose lessons last', () => {
    const sections: Section[] = [
      { _id: 's2', title: 'Second', order: 2, lessonIds: ['a'] },
      { _id: 's1', title: 'First', order: 1, lessonIds: ['c', 'b'] },
    ]
    const groups = groupLessonsBySection(lessons, sections)

    expect(groups.map((g) => g.section?.title ?? null)).toEqual(['First', 'Second', null])
    expect(groups[0]!.lessons.map((l) => l._id)).toEqual(['b', 'c'])
    expect(groups[1]!.lessons.map((l) => l._id)).toEqual(['a'])
    expect(groups[2]!.lessons.map((l) => l._id)).toEqual(['d'])
  })

  it('skips chapters that have no visible lessons', () => {
    const sections: Section[] = [
      { _id: 's1', title: 'Empty', order: 1, lessonIds: ['hidden'] },
      { _id: 's2', title: 'Full', order: 2, lessonIds: ['a', 'b', 'c', 'd'] },
    ]
    const groups = groupLessonsBySection(lessons, sections)

    expect(groups).toHaveLength(1)
    expect(groups[0]!.section?.title).toBe('Full')
  })

  it('falls back to a plain list when no chapter has a visible lesson', () => {
    const sections: Section[] = [{ _id: 's1', title: 'Empty', order: 1, lessonIds: ['hidden'] }]
    expect(groupLessonsBySection(lessons, sections)).toEqual([{ section: null, lessons }])
  })
})
