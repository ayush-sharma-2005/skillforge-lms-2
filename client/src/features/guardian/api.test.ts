import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/lib/api'
import {
  acceptInvite,
  fetchChildProgress,
  fetchLinkedStudents,
  fetchMyGuardians,
  inviteGuardian,
  revokeGuardian,
  updateGuardianPermissions,
} from './api'
import { buildAccessLink, buildInviteLink, extractInviteToken } from './helpers'

vi.mock('@/lib/api', () => ({
  api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), del: vi.fn() },
}))

const perms = { viewCourses: true, viewProgress: true, viewCertificates: false, viewAttendanceTime: true }

beforeEach(() => {
  vi.clearAllMocks()
})

describe('guardian api', () => {
  it('returns the guardians array and falls back to an empty list', async () => {
    vi.mocked(api.get).mockResolvedValueOnce([{ _id: 'l1' }])
    expect(await fetchMyGuardians()).toEqual([{ _id: 'l1' }])
    expect(api.get).toHaveBeenCalledWith('/guardians/my-guardians')

    vi.mocked(api.get).mockResolvedValueOnce({ unexpected: true })
    expect(await fetchMyGuardians()).toEqual([])
  })

  it('posts the invite body as is', async () => {
    vi.mocked(api.post).mockResolvedValue({ id: 'l1', inviteToken: 'tok' })
    const input = { guardianEmail: 'mom@x.com', relationship: 'parent' as const, permissions: perms }

    await inviteGuardian(input)

    expect(api.post).toHaveBeenCalledWith('/guardians/invite', input)
  })

  it('wraps permissions in a permissions object when updating', async () => {
    vi.mocked(api.patch).mockResolvedValue({})

    await updateGuardianPermissions('l1', { viewCourses: false })

    expect(api.patch).toHaveBeenCalledWith('/guardians/l1/permissions', { permissions: { viewCourses: false } })
  })

  it('revokes and accepts on the right routes', async () => {
    vi.mocked(api.post).mockResolvedValue({})

    await revokeGuardian('l1')
    await acceptInvite('abc123')

    expect(api.post).toHaveBeenNthCalledWith(1, '/guardians/l1/revoke')
    expect(api.post).toHaveBeenNthCalledWith(2, '/guardians/accept/abc123')
  })

  it('loads linked students and one student progress', async () => {
    vi.mocked(api.get).mockResolvedValueOnce([{ linkId: 'k1' }])
    expect(await fetchLinkedStudents()).toEqual([{ linkId: 'k1' }])
    expect(api.get).toHaveBeenCalledWith('/guardians/students')

    vi.mocked(api.get).mockResolvedValueOnce({ student: { id: 's1', name: 'Sara' } })
    await fetchChildProgress('s1')
    expect(api.get).toHaveBeenLastCalledWith('/guardians/students/s1/progress')
  })
})

describe('invite helpers', () => {
  it('builds the invite link without a double slash', () => {
    expect(buildInviteLink('tok1', 'http://localhost:5173/')).toBe('http://localhost:5173/guardian/accept/tok1')
    expect(buildAccessLink('tok1', 'parent@gmail.com', 'http://localhost:5173/')).toBe(
      'http://localhost:5173/guardian/access?email=parent%40gmail.com&code=tok1',
    )
  })

  it('reads the code from a full link, a link with a query, or a bare code', () => {
    expect(extractInviteToken('http://localhost:5173/guardian/accept/abc123')).toBe('abc123')
    expect(extractInviteToken('  http://x.com/guardian/accept/abc123?ref=wa ')).toBe('abc123')
    expect(extractInviteToken('abc123')).toBe('abc123')
  })

  it('returns an empty string for text that is not a code', () => {
    expect(extractInviteToken('')).toBe('')
    expect(extractInviteToken('https://')).toBe('')
    expect(extractInviteToken('hello world')).toBe('')
  })
})