import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/lib/api'
import { approveCourse, deleteAdminCourse, fetchAdminCourses, fetchAdminUsers, rejectCourse, setUserActive } from './api'

vi.mock('@/lib/api', () => ({
  api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), del: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('admin api', () => {
  it('maps the users response and sends filters as query params', async () => {
    vi.mocked(api.get).mockResolvedValue({
      users: [{ _id: 'u1', name: 'Sara', email: 's@x.com', role: 'student', isActive: true }],
      pagination: { totalUsers: 25, currentPage: 2, totalPages: 3, limit: 10 },
    })

    const result = await fetchAdminUsers({ page: 2, search: 'sara', role: 'student', status: 'inactive' })

    expect(api.get).toHaveBeenCalledWith(
      '/admin/users',
      { page: 2, limit: 10, search: 'sara', role: 'student', isActive: 'false' },
      undefined,
    )
    expect(result.users).toHaveLength(1)
    expect(result.pagination).toEqual({ total: 25, page: 2, totalPages: 3, limit: 10 })
  })

  it('leaves empty filters out of the users request', async () => {
    vi.mocked(api.get).mockResolvedValue({ users: [] })

    const result = await fetchAdminUsers({ page: 1, search: '', role: '', status: '' })

    expect(api.get).toHaveBeenCalledWith(
      '/admin/users',
      { page: 1, limit: 10, search: undefined, role: undefined, isActive: undefined },
      undefined,
    )
    expect(result.users).toEqual([])
    expect(result.pagination.total).toBe(0)
  })

  it('sends isActive in the body when changing a user status', async () => {
    vi.mocked(api.patch).mockResolvedValue({ userId: 'u1', isActive: false })

    await setUserActive('u1', false)

    expect(api.patch).toHaveBeenCalledWith('/admin/users/u1/status', { isActive: false })
  })

  it('maps the courses response and the published filter', async () => {
    vi.mocked(api.get).mockResolvedValue({
      courses: [{ _id: 'c1', title: 'React 101', isPublished: false }],
      pagination: { totalCourses: 1, currentPage: 1, totalPages: 1, limit: 10 },
    })

    const result = await fetchAdminCourses({ page: 1, search: 'react', status: 'unpublished' })

    expect(api.get).toHaveBeenCalledWith(
      '/admin/courses',
      { page: 1, limit: 10, search: 'react', isPublished: 'false' },
      undefined,
    )
    expect(result.courses[0]?.title).toBe('React 101')
    expect(result.pagination.total).toBe(1)
  })

  it('calls approve, reject and delete on the right course routes', async () => {
    vi.mocked(api.patch).mockResolvedValue({})
    vi.mocked(api.del).mockResolvedValue({})

    await approveCourse('c1')
    await rejectCourse('c1')
    await deleteAdminCourse('c1')

    expect(api.patch).toHaveBeenNthCalledWith(1, '/admin/courses/c1/approve')
    expect(api.patch).toHaveBeenNthCalledWith(2, '/admin/courses/c1/reject')
    expect(api.del).toHaveBeenCalledWith('/admin/courses/c1')
  })
})