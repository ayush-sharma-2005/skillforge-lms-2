// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AcceptInvitePage } from './AcceptInvitePage'
import { acceptInvite } from './api'

vi.mock('./api', () => ({
  acceptInvite: vi.fn(),
}))

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/guardian/accept/tok9']}>
        <Routes>
          <Route path="/guardian/accept/:inviteToken" element={<AcceptInvitePage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.mocked(acceptInvite).mockResolvedValue({
    _id: 'l1',
    status: 'accepted',
    relationship: 'parent',
    student: { _id: 's1', name: 'Sara Student' },
  })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('AcceptInvitePage', () => {
  it('accepts the invite only after the button is clicked', async () => {
    renderPage()

    expect(acceptInvite).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Accept invitation' }))

    await waitFor(() => expect(acceptInvite).toHaveBeenCalledWith('tok9'))
    expect(await screen.findByText('Invitation accepted')).toBeTruthy()
    expect(screen.getByText(/Sara Student/)).toBeTruthy()
  })

  it('shows the server message when the invite is not valid', async () => {
    vi.mocked(acceptInvite).mockRejectedValue(new Error('Invalid or expired invitation token'))
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Accept invitation' }))

    expect(await screen.findByText('Invalid or expired invitation token')).toBeTruthy()
  })
})