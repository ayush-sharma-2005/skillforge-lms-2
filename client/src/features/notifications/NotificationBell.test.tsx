import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NotificationBell } from './NotificationBell'
import * as api from './api'

vi.mock('./api')

const list = {
  unreadCount: 2,
  notifications: [
    { _id: 'n1', type: 'grade_received', title: 'Grade received', message: 'Quiz 1: 8/10', link: '/x', readAt: null, createdAt: new Date().toISOString() },
    { _id: 'n2', type: 'new_submission', title: 'New submission received', message: 'Ayush submitted Quiz 1', readAt: null, createdAt: new Date().toISOString() },
  ],
}

function renderBell() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <NotificationBell />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('NotificationBell', () => {
  afterEach(() => {
    cleanup()
    vi.resetAllMocks()
  })

  it('shows the unread count and lists notifications when opened', async () => {
    vi.mocked(api.fetchNotifications).mockResolvedValue(list as never)
    renderBell()

    const button = await screen.findByRole('button', { name: 'Notifications, 2 unread' })
    fireEvent.click(button)
    expect(screen.getByText('Grade received')).toBeTruthy()
    expect(screen.getByText('New submission received')).toBeTruthy()
  })

  it('marks a notification read when clicked', async () => {
    vi.mocked(api.fetchNotifications).mockResolvedValue(list as never)
    vi.mocked(api.markNotificationRead).mockResolvedValue({} as never)
    renderBell()

    fireEvent.click(await screen.findByRole('button', { name: /Notifications/ }))
    fireEvent.click(screen.getByText('New submission received'))
    await waitFor(() => expect(api.markNotificationRead).toHaveBeenCalled())
    expect(vi.mocked(api.markNotificationRead).mock.calls[0]?.[0]).toBe('n2')
  })

  it('shows an empty state', async () => {
    vi.mocked(api.fetchNotifications).mockResolvedValue({ unreadCount: 0, notifications: [] })
    renderBell()
    fireEvent.click(await screen.findByRole('button', { name: 'Notifications' }))
    expect(screen.getByText('No notifications yet.')).toBeTruthy()
  })
})
