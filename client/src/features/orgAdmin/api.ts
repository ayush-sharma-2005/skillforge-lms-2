import { api } from '@/lib/api'
import type {
  Organization,
  OrgMember,
  OrgAnalytics,
  BulkEnrollResult,
  GuardianStudent,
  StudentProgressForGuardian,
} from './types'

export function fetchOrganizations(): Promise<{ organizations: Organization[] }> {
  return api.get<{ organizations: Organization[] }>('/organizations')
}

export function fetchOrganization(id: string): Promise<{ organization: Organization }> {
  return api.get<{ organization: Organization }>(`/organizations/${id}`)
}

export function fetchOrgMembers(id: string): Promise<{ members: OrgMember[] }> {
  return api.get<{ members: OrgMember[] }>(`/organizations/${id}/members`)
}

export function fetchOrgAnalytics(id: string): Promise<OrgAnalytics> {
  return api.get<OrgAnalytics>(`/organizations/${id}/analytics`)
}

export function bulkEnroll(
  id: string,
  emails: string[],
  courseId: string,
): Promise<BulkEnrollResult> {
  return api.post<BulkEnrollResult>(`/organizations/${id}/bulk-enroll`, { emails, courseId })
}

export function fetchGuardianStudents(): Promise<{ students: GuardianStudent[] }> {
  return api.get<{ students: GuardianStudent[] }>('/guardians/students')
}

export function fetchStudentProgress(studentId: string): Promise<StudentProgressForGuardian> {
  return api.get<StudentProgressForGuardian>(`/guardians/students/${studentId}/progress`)
}
