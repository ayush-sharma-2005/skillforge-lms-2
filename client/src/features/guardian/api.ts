import { api } from '@/lib/api'
import type {
  AcceptResult,
  ChildProgress,
  GuardianLink,
  GuardianPermissions,
  InviteInput,
  InviteResult,
  LinkedStudent,
} from './types'

// The guardian endpoints send a plain array in `data`, not an object.

export async function fetchMyGuardians(): Promise<GuardianLink[]> {
  const raw = await api.get<GuardianLink[]>('/guardians/my-guardians')
  return Array.isArray(raw) ? raw : []
}

export function inviteGuardian(input: InviteInput): Promise<InviteResult> {
  return api.post<InviteResult>('/guardians/invite', input)
}

export function updateGuardianPermissions(linkId: string, permissions: Partial<GuardianPermissions>): Promise<GuardianLink> {
  return api.patch<GuardianLink>(`/guardians/${linkId}/permissions`, { permissions })
}

export function revokeGuardian(linkId: string): Promise<GuardianLink> {
  return api.post<GuardianLink>(`/guardians/${linkId}/revoke`)
}

export function acceptInvite(token: string): Promise<AcceptResult> {
  return api.post<AcceptResult>(`/guardians/accept/${encodeURIComponent(token)}`)
}

export async function fetchLinkedStudents(): Promise<LinkedStudent[]> {
  const raw = await api.get<LinkedStudent[]>('/guardians/students')
  return Array.isArray(raw) ? raw : []
}

export function fetchChildProgress(studentId: string): Promise<ChildProgress> {
  return api.get<ChildProgress>(`/guardians/students/${studentId}/progress`)
}