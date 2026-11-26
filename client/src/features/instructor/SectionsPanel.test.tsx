import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Lesson, Section } from '@/types'

const mocks = vi.hoisted(() => ({
  sections: [] as Section[],
  createSection: vi.fn(),
  renameSection: vi.fn(),
  deleteSection: vi.fn(),
  reorderSections: vi.fn(),
  assignLessonToSection: vi.fn(),
}))

vi.mock('@/features/courses/api', () => ({ useCourseSections: () => ({ data: mocks.sections }) }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('./sectionApi', () => ({
  createSection: mocks.createSection,
  renameSection: mocks.renameSection,
  deleteSection: mocks.deleteSection,
  reorderSections: mocks.reorderSections,
  assignLessonToSection: mocks.assignLessonToSection,
}))

import { SectionsPanel } from './SectionsPanel'

const lessons = [{ _id: 'l1', title: 'Intro video' }] as Lesson[]

function renderPanel() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <SectionsPanel courseId="c1" lessons={lessons} />
    </QueryClientProvider>,
  )
}

describe('SectionsPanel', () => {
  beforeEach(() => {
    mocks.sections = [
      { _id: 's1', title: 'Basics', order: 1, lessonIds: [] },
      { _id: 's2', title: 'Advanced', order: 2, lessonIds: [] },
    ]
    Object.values(mocks).forEach((m) => typeof m === 'function' && m.mockReset().mockResolvedValue({}))
  })
  afterEach(() => cleanup())

  it('adds a chapter', async () => {
    renderPanel()

    fireEvent.change(screen.getByLabelText('New chapter name'), { target: { value: 'Projects' } })
    fireEvent.click(screen.getByRole('button', { name: /add chapter/i }))

    await waitFor(() => expect(mocks.createSection).toHaveBeenCalledWith('c1', 'Projects'))
  })

  it('moves a chapter down by sending the full new order', async () => {
    renderPanel()

    fireEvent.click(screen.getByRole('button', { name: 'Move chapter 1 down' }))

    await waitFor(() => expect(mocks.reorderSections).toHaveBeenCalledWith('c1', ['s2', 's1']))
  })

  it('cannot move the first chapter up or the last one down', () => {
    renderPanel()

    expect((screen.getByRole('button', { name: 'Move chapter 1 up' }) as HTMLButtonElement).disabled).toBe(true)
    expect((screen.getByRole('button', { name: 'Move chapter 2 down' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('puts a lesson into a chapter', async () => {
    renderPanel()

    fireEvent.change(screen.getByLabelText('Chapter for Intro video'), { target: { value: 's2' } })

    await waitFor(() => expect(mocks.assignLessonToSection).toHaveBeenCalledWith('l1', 's2'))
  })
})
