// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AdminUsersPage } from './AdminUsersPage'
import { fetchAdminUsers, setUserActive } from './api'

vi.mock('./api', () => ({
  fetchAdminUsers: vi.fn(),
  setUserActive: vi.fn(),
}))

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'me', name: 'Admin Boss', email: 'a@x.com', role: 'admin' } }),
}))

const users = [
  { _id: 'me', name: 'Admin Boss', email: 'a@x.com', role: 'admin', isActive: true },
  { _id: 'u2', name: 'Sara Student', email: 's@x.com', role: 'student', isActive: true },
  { _id: 'u3', name: 'Ravi Teacher', email: 'r@x.com', role: 'instructor', isActive: false },
]

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <AdminUsersPage />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.mocked(fetchAdminUsers).mockResolvedValue({
    users,
    pagination: { total: 3, page: 1, totalPages: 1, limit: 10 },
  } as Awaited<ReturnType<typeof fetchAdminUsers>>)
  vi.mocked(setUserActive).mockResolvedValue({ userId: 'u2', isActive: false })
  vi.stubGlobal('confirm', vi.fn(() => true))
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

describe('AdminUsersPage', () => {
  it('lists users returned by the server', async () => {
    renderPage()

    expect(await screen.findByText('Sara Student')).toBeTruthy()
    expect(screen.getByText('Ravi Teacher')).toBeTruthy()
    expect(screen.getByText('3 users in total')).toBeTruthy()
  })

  it('does not let the admin deactivate their own account', async () => {
    renderPage()

    const own = (await screen.findByRole('button', { name: 'Deactivate Admin Boss' })) as HTMLButtonElement
    expect(own.disabled).toBe(true)
  })

  it('deactivates another user after confirming', async () => {
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Deactivate Sara Student' }))

    await waitFor(() => expect(setUserActive).toHaveBeenCalledWith('u2', false))
  })

  it('activates an inactive user without asking for confirmation', async () => {
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Activate Ravi Teacher' }))

    await waitFor(() => expect(setUserActive).toHaveBeenCalledWith('u3', true))
    expect(window.confirm).not.toHaveBeenCalled()
  })
})