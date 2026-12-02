import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ request: vi.fn() }))

vi.mock('@/lib/api', () => ({
  request: mocks.request,
  getErrorMessage: (e: unknown) => (e instanceof Error ? e.message : 'error'),
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('./api', () => ({
  fetchInstructorDashboard: () =>
    Promise.resolve({
      courses: [
        { courseId: 'c1', title: 'HTML Basics' },
        { courseId: 'c2', title: 'CSS Basics' },
        { courseId: 'c3', title: 'JavaScript Basics' },
      ],
    }),
}))

import { InstructorPathsPage } from './InstructorPathsPage'

const savedPath = {
  _id: 'p1',
  title: 'Web Roadmap',
  description: 'Learn the web from scratch',
  category: 'Web Development',
  level: 'beginner',
  thumbnail: 'https://example.com/banner.jpg',
  isPublished: false,
  courses: [
    { course: { _id: 'c1', title: 'HTML Basics' }, order: 1, prerequisites: [] },
    { course: { _id: 'c2', title: 'CSS Basics' }, order: 2, prerequisites: ['c1'] },
  ],
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <InstructorPathsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('InstructorPathsPage edit', () => {
  beforeEach(() => {
    mocks.request.mockReset()
    mocks.request.mockImplementation((url: string) => {
      if (url.includes('instructor/my-paths')) return Promise.resolve({ learningPaths: [savedPath] })
      return Promise.resolve({ learningPath: savedPath })
    })
  })
  afterEach(() => cleanup())

  it('opens the popup filled with the path and saves added/removed courses with PATCH', async () => {
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: /edit/i }))

    expect(screen.getByText('Edit Learning Path')).toBeTruthy()
    expect((screen.getByLabelText(/path title/i) as HTMLInputElement).value).toBe('Web Roadmap')
    expect((screen.getByLabelText(/thumbnail/i) as HTMLInputElement).value).toBe('https://example.com/banner.jpg')

    // remove HTML Basics, add JavaScript Basics
    fireEvent.click(screen.getByRole('button', { name: 'HTML Basics' }))
    fireEvent.click(screen.getByRole('button', { name: 'JavaScript Basics' }))
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }))

    await waitFor(() => {
      const call = mocks.request.mock.calls.find(([url]) => url === '/api/learning-paths/p1')
      expect(call).toBeTruthy()
      const [, options] = call as [string, { method: string; body: { courses: { course: string; order: number; prerequisites: string[] }[] } }]
      expect(options.method).toBe('PATCH')
      expect(options.body.courses).toEqual([
        // c2 keeps working: its old prerequisite c1 was removed, so it is dropped
        { course: 'c2', order: 1, prerequisites: [] },
        { course: 'c3', order: 2, prerequisites: [] },
      ])
    })
  })

  it('creates a new path with POST when Create is used', async () => {
    renderPage()
    fireEvent.click((await screen.findAllByRole('button', { name: /create learning path/i }))[0] as HTMLElement)
    expect(screen.getByText('Create New Learning Path')).toBeTruthy()

    fireEvent.change(screen.getByLabelText(/path title/i), { target: { value: 'New path' } })
    fireEvent.change(screen.getByPlaceholderText(/detailed curriculum/i), { target: { value: 'A long enough description' } })
    fireEvent.click(await screen.findByRole('button', { name: 'CSS Basics' }))
    fireEvent.click(screen.getByRole('button', { name: /^create path$/i }))

    await waitFor(() => {
      const call = mocks.request.mock.calls.find(([url, o]) => url === '/api/learning-paths' && (o as { method?: string })?.method === 'POST')
      expect(call).toBeTruthy()
    })
  })
})
