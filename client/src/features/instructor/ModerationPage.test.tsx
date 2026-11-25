import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FlaggedDiscussion } from './moderationApi'

const mocks = vi.hoisted(() => ({
  fetchInstructorDashboard: vi.fn(),
  fetchFlaggedDiscussions: vi.fn(),
  moderateDiscussion: vi.fn(),
  deleteDiscussion: vi.fn(),
  replyToDiscussion: vi.fn(),
}))

vi.mock('./api', () => ({ fetchInstructorDashboard: mocks.fetchInstructorDashboard }))
vi.mock('./moderationApi', () => ({
  fetchFlaggedDiscussions: mocks.fetchFlaggedDiscussions,
  moderateDiscussion: mocks.moderateDiscussion,
  deleteDiscussion: mocks.deleteDiscussion,
  replyToDiscussion: mocks.replyToDiscussion,
}))

import { ModerationPage } from './ModerationPage'

const flagged: FlaggedDiscussion = {
  _id: 'd1',
  content: 'This is spam content',
  status: 'flagged',
  isPinned: false,
  createdAt: '2026-11-20T10:00:00.000Z',
  user: { name: 'Student One' },
  lesson: { title: 'Intro lesson' },
  reports: [{ reportedBy: { name: 'Student Two' }, reason: 'Looks like spam', createdAt: '2026-11-20T11:00:00.000Z' }],
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ModerationPage />
    </QueryClientProvider>,
  )
}

describe('ModerationPage', () => {
  beforeEach(() => {
    Object.values(mocks).forEach((m) => m.mockReset())
    mocks.fetchInstructorDashboard.mockResolvedValue({
      totalCourses: 1,
      totalStudents: 0,
      totalRevenue: 0,
      courses: [{ courseId: 'c1', title: 'React', totalEnrollments: 0, completionRate: 0, averageProgress: 0, revenue: 0, isPublished: true }],
    })
  })
  afterEach(() => cleanup())

  it('shows a reported post with its reports', async () => {
    mocks.fetchFlaggedDiscussions.mockResolvedValue([flagged])
    renderPage()

    expect(await screen.findByText('This is spam content')).toBeTruthy()
    expect(screen.getByText('1 report')).toBeTruthy()
    expect(screen.getByText('Looks like spam')).toBeTruthy()
    expect(mocks.fetchFlaggedDiscussions).toHaveBeenCalledWith('c1')
  })

  it('shows an empty state when nothing is reported', async () => {
    mocks.fetchFlaggedDiscussions.mockResolvedValue([])
    renderPage()

    expect(await screen.findByText('Nothing to review')).toBeTruthy()
  })

  it('hides a post when the instructor clicks Hide', async () => {
    mocks.fetchFlaggedDiscussions.mockResolvedValue([flagged])
    mocks.moderateDiscussion.mockResolvedValue({})
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: /hide/i }))

    await waitFor(() => expect(mocks.moderateDiscussion).toHaveBeenCalledWith('d1', { status: 'hidden' }))
  })
})