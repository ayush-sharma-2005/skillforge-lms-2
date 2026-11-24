import { api } from '@/lib/api'
import type { CourseAnalytics, CourseStudent, InstructorDashboard } from './types'

export function fetchInstructorDashboard(): Promise<InstructorDashboard> {
  return api.get<InstructorDashboard>('/instructors/dashboard')
}

export function fetchCourseAnalytics(courseId: string): Promise<CourseAnalytics> {
  return api.get<CourseAnalytics>(`/instructors/analytics/courses/${courseId}`)
}

export function fetchOverviewAnalytics(): Promise<InstructorDashboard> {
  return api.get<InstructorDashboard>('/instructors/analytics/overview')
}

export function fetchCourseStudents(courseId: string): Promise<{ students: CourseStudent[] }> {
  return api.get<{ students: CourseStudent[] }>(`/instructors/courses/${courseId}/students`)
}
