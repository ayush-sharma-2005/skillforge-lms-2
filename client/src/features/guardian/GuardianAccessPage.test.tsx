// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { GuardianAccessPage } from './GuardianAccessPage'
import { ApiError } from '@/lib/api'

const guardianAccess = vi.fn()
let currentUser: { role: string } | null = null

// The theme toggle needs a ThemeProvider / matchMedia, which is not what this test is about.
vi.mock('@/components/ui/ThemeToggle', () => ({ ThemeToggle: () => null }))

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ user: currentUser, guardianAccess }),
}))

function renderPage(url = '/guardian/access') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/guardian/access" element={<GuardianAccessPage />} />
        <Route path="/guardian" element={<p>Guardian dashboard</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  currentUser = null
})

describe('GuardianAccessPage', () => {
  it('prefills email and code from the link, signs in and opens the guardian dashboard', async () => {
    guardianAccess.mockResolvedValue({ role: 'guardian' })
    renderPage('/guardian/access?email=parent%40gmail.com&code=abcdef1234567890')

    expect((screen.getByLabelText('Your email') as HTMLInputElement).value).toBe('parent@gmail.com')
    fireEvent.click(screen.getByRole('button', { name: /view my student/i }))

    await waitFor(() =>
      expect(guardianAccess).toHaveBeenCalledWith({ email: 'parent@gmail.com', code: 'abcdef1234567890' }),
    )
    expect(await screen.findByText('Guardian dashboard')).toBeTruthy()
  })

  it('accepts a full pasted invite link in the code box', async () => {
    guardianAccess.mockResolvedValue({ role: 'guardian' })
    renderPage()

    fireEvent.change(screen.getByLabelText('Your email'), { target: { value: 'p@x.com' } })
    fireEvent.change(screen.getByLabelText('Invite code'), {
      target: { value: 'http://localhost:5173/guardian/accept/abcdef1234567890' },
    })
    fireEvent.click(screen.getByRole('button', { name: /view my student/i }))

    await waitFor(() => expect(guardianAccess).toHaveBeenCalledWith({ email: 'p@x.com', code: 'abcdef1234567890' }))
  })

  it('does not call the server when the code is missing', async () => {
    renderPage()
    fireEvent.change(screen.getByLabelText('Your email'), { target: { value: 'p@x.com' } })
    fireEvent.click(screen.getByRole('button', { name: /view my student/i }))

    expect(await screen.findByText('Enter the invite code you received.')).toBeTruthy()
    expect(guardianAccess).not.toHaveBeenCalled()
  })

  it('shows the server error and a sign-in shortcut when the email already has an account', async () => {
    guardianAccess.mockRejectedValue(
      new ApiError(409, 'This email already has a SkillForge account. Please log in with it, then open the invite link.'),
    )
    renderPage('/guardian/access?email=s%40x.com&code=abcdef1234567890')
    fireEvent.click(screen.getByRole('button', { name: /view my student/i }))

    expect(await screen.findByText(/already has a SkillForge account/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Sign in and accept the invite' })).toBeTruthy()
  })

  it('sends a signed-in guardian straight to the dashboard', () => {
    currentUser = { role: 'guardian' }
    renderPage()
    expect(screen.getByText('Guardian dashboard')).toBeTruthy()
  })
})
