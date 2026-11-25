import { api } from '@/lib/api'

export type PeerReviewStatus = 'assigned' | 'in_progress' | 'completed' | 'expired'

/** One review from GET /api/peer-reviews/assignment/:assignmentId */
export interface AssignmentPeerReview {
  _id: string
  status: PeerReviewStatus
  deadline: string
  score?: number
  feedback?: string
  submittedAt?: string
  reviewer: { name: string; email?: string } | null
  author: { name: string; email?: string } | null
}

export interface AssignmentPeerReviews {
  total: number
  completed: number
  completionRate: number
  reviews: AssignmentPeerReview[]
}

export function fetchAssignmentPeerReviews(assignmentId: string): Promise<AssignmentPeerReviews> {
  return api.get<AssignmentPeerReviews>(`/peer-reviews/assignment/${assignmentId}`)
}

/** Round-robin assignment. Returns how many NEW reviews were created (existing ones are skipped). */
export async function assignPeerReviews(assignmentId: string, deadline?: string): Promise<number> {
  const created = await api.post<unknown>('/peer-reviews/assign', {
    assignmentId,
    ...(deadline ? { deadline } : {}),
  })
  return Array.isArray(created) ? created.length : 0
}