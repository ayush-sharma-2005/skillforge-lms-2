import { api } from '@/lib/api'
import type {
  Organization,
  OrgMember,
  OrgAnalytics,
  BulkEnrollResult,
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