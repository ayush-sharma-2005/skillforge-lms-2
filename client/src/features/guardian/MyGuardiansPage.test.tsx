// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MyGuardiansPage } from './MyGuardiansPage'
import { fetchMyGuardians, inviteGuardian, revokeGuardian, updateGuardianPermissions } from './api'
import type { GuardianLink } from './types'

vi.mock('./api', () => ({
  fetchMyGuardians: vi.fn(),
  inviteGuardian: vi.fn(),
  updateGuardianPermissions: vi.fn(),
  revokeGuardian: vi.fn(),
}))

const perms = { viewCourses: true, viewProgress: true, viewCertificates: true, viewAttendanceTime: true }

const links: GuardianLink[] = [
  {
    _id: 'l1',
    guardianEmail: 'dad@x.com',
    guardianUser: { _id: 'g1', name: 'Dad Kumar', email: 'dad@x.com' },
    relationship: 'parent',
    inviteToken: 'tokA',
    status: 'accepted',
    permissions: perms,
  },
  {
    _id: 'l2',
    guardianEmail: 'mentor@x.com',
    guardianUser: null,
    relationship: 'mentor',
    inviteToken: 'tokB',
    status: 'pending',
    permissions: perms,
  },
]

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MyGuardiansPage />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.mocked(fetchMyGuardians).mockResolvedValue(links)
  vi.mocked(inviteGuardian).mockResolvedValue({
    id: 'l9',
    guardianEmail: 'mom@x.com',
    relationship: 'parent',
    status: 'pending',
    inviteToken: 'tok123',
    permissions: perms,
  })
  vi.mocked(updateGuardianPermissions).mockResolvedValue(links[0] as GuardianLink)
  vi.mocked(revokeGuardian).mockResolvedValue(links[0] as GuardianLink)
  vi.stubGlobal('confirm', vi.fn(() => true))
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

describe('MyGuardiansPage', () => {
  it('lists guardians with their status', async () => {
    renderPage()

    expect(await screen.findByText('Dad Kumar')).toBeTruthy()
    expect(screen.getByText('Accepted')).toBeTruthy()
    expect(screen.getByText('Pending')).toBeTruthy()
  })

  it('revokes access after confirming', async () => {
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Revoke access for dad@x.com' }))

    await waitFor(() => expect(revokeGuardian).toHaveBeenCalledWith('l1'))
  })

  it('updates one permission for one guardian', async () => {
    renderPage()

    // Order in the page: invite form first, then each guardian card.
       await waitFor(() => expect(screen.getAllByRole('checkbox', { name: 'Courses' }).length).toBeGreaterThan(1))
    const boxes = screen.getAllByRole('checkbox', { name: 'Courses' })
    const accepted = boxes[1]
    if (!accepted) throw new Error('Checkbox for the accepted guardian was not found')
    fireEvent.click(accepted)

    await waitFor(() => expect(updateGuardianPermissions).toHaveBeenCalledWith('l1', { viewCourses: false }))
  })

  it('creates an invite and shows the link to share', async () => {
    renderPage()

    fireEvent.change(await screen.findByLabelText('Guardian email'), { target: { value: 'mom@x.com' } })
    fireEvent.click(screen.getByRole('button', { name: /create invite/i }))

    await waitFor(() =>
      expect(inviteGuardian).toHaveBeenCalledWith({
        guardianEmail: 'mom@x.com',
        relationship: 'parent',
        permissions: perms,
      }),
    )
    // Parent access link (email + code prefilled) and the bare invite code
    expect(await screen.findByDisplayValue(/guardian\/access\?email=mom%40x\.com&code=tok123/)).toBeTruthy()
    expect(screen.getByDisplayValue('tok123')).toBeTruthy()
  })
})