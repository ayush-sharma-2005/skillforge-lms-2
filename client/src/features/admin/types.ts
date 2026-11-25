import type { UserRole } from '@/types'

/** GET /api/admin/dashboard */
export interface AdminStats {
  users: { total: number; students: number; instructors: number }
  courses: { total: number; published: number; unpublished: number }
  totalEnrollments: number
}

export interface PageInfo {
  total: number
  page: number
  totalPages: number
  limit: number
}

/** One user from GET /api/admin/users (password fields are removed by the server). */
export interface AdminUser {
  _id: string
  name: string
  email: string
  role: UserRole
  isActive: boolean
  isEmailVerified?: boolean
  createdAt?: string
}

export interface AdminUsersResult {
  users: AdminUser[]
  pagination: PageInfo
}

/** One course from GET /api/admin/courses (instructor is populated with name + email). */
export interface AdminCourse {
  _id: string
  title: string
  category: string
  level: string
  price: number
  isPublished: boolean
  createdAt?: string
  instructor: { _id: string; name: string; email?: string } | null
}

export interface AdminCoursesResult {
  courses: AdminCourse[]
  pagination: PageInfo
}

/** The server role filter only accepts these three values. */
export type UserRoleFilter = '' | 'student' | 'instructor' | 'admin'

export interface UserFilters {
  page: number
  search: string
  role: UserRoleFilter
  status: '' | 'active' | 'inactive'
}

export interface CourseFilters {
  page: number
  search: string
  status: '' | 'published' | 'unpublished'
}