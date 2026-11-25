import { api } from '@/lib/api'
import type {
  AdminCoursesResult,
  AdminStats,
  AdminUsersResult,
  CourseFilters,
  UserFilters,
} from './types'

export const ADMIN_PAGE_SIZE = 10

/** Raw shapes sent by server/src/modules/admin/admin.controller.ts */
interface ServerUsers {
  users: AdminUsersResult['users']
  pagination: { totalUsers: number; currentPage: number; totalPages: number; limit: number }
}

interface ServerCourses {
  courses: AdminCoursesResult['courses']
  pagination: { totalCourses: number; currentPage: number; totalPages: number; limit: number }
}

export function fetchAdminStats(): Promise<AdminStats> {
  return api.get<AdminStats>('/admin/dashboard')
}

export async function fetchAdminUsers(filters: UserFilters, signal?: AbortSignal): Promise<AdminUsersResult> {
  const raw = await api.get<ServerUsers>(
    '/admin/users',
    {
      page: filters.page,
      limit: ADMIN_PAGE_SIZE,
      search: filters.search || undefined,
      role: filters.role || undefined,
      isActive: filters.status === '' ? undefined : filters.status === 'active' ? 'true' : 'false',
    },
    signal,
  )
  return {
    users: raw.users ?? [],
    pagination: {
      total: raw.pagination?.totalUsers ?? 0,
      page: raw.pagination?.currentPage ?? filters.page,
      totalPages: raw.pagination?.totalPages ?? 1,
      limit: raw.pagination?.limit ?? ADMIN_PAGE_SIZE,
    },
  }
}

export function setUserActive(userId: string, isActive: boolean): Promise<{ userId: string; isActive: boolean }> {
  return api.patch<{ userId: string; isActive: boolean }>(`/admin/users/${userId}/status`, { isActive })
}

export async function fetchAdminCourses(filters: CourseFilters, signal?: AbortSignal): Promise<AdminCoursesResult> {
  const raw = await api.get<ServerCourses>(
    '/admin/courses',
    {
      page: filters.page,
      limit: ADMIN_PAGE_SIZE,
      search: filters.search || undefined,
      isPublished: filters.status === '' ? undefined : filters.status === 'published' ? 'true' : 'false',
    },
    signal,
  )
  return {
    courses: raw.courses ?? [],
    pagination: {
      total: raw.pagination?.totalCourses ?? 0,
      page: raw.pagination?.currentPage ?? filters.page,
      totalPages: raw.pagination?.totalPages ?? 1,
      limit: raw.pagination?.limit ?? ADMIN_PAGE_SIZE,
    },
  }
}

/** "Approve" on the server means publish. */
export function approveCourse(courseId: string): Promise<{ courseId: string; isPublished: boolean }> {
  return api.patch<{ courseId: string; isPublished: boolean }>(`/admin/courses/${courseId}/approve`)
}

/** "Reject" on the server means unpublish. */
export function rejectCourse(courseId: string): Promise<{ courseId: string; isPublished: boolean }> {
  return api.patch<{ courseId: string; isPublished: boolean }>(`/admin/courses/${courseId}/reject`)
}

export function deleteAdminCourse(courseId: string): Promise<unknown> {
  return api.del<unknown>(`/admin/courses/${courseId}`)
}