import { api } from '@/lib/api'

export interface DiscussionReport {
  reportedBy: { name: string; email?: string } | null
  reason: string
  createdAt: string
}

/** One item from GET /api/discussions/courses/:courseId/flagged */
export interface FlaggedDiscussion {
  _id: string
  content: string
  status: 'active' | 'flagged' | 'hidden'
  isPinned: boolean
  parentDiscussionId?: string | null
  createdAt: string
  user: { name: string; email?: string } | null
  lesson: { title: string; order?: number } | null
  reports: DiscussionReport[]
}

export function fetchFlaggedDiscussions(courseId: string): Promise<FlaggedDiscussion[]> {
  return api
    .get<{ flaggedDiscussions: FlaggedDiscussion[] }>(`/discussions/courses/${courseId}/flagged`)
    .then((d) => d.flaggedDiscussions ?? [])
}

export function moderateDiscussion(
  discussionId: string,
  body: { status?: 'active' | 'flagged' | 'hidden'; isPinned?: boolean },
): Promise<unknown> {
  return api.patch<unknown>(`/discussions/${discussionId}/moderate`, body)
}

export function deleteDiscussion(discussionId: string): Promise<unknown> {
  return api.del<unknown>(`/discussions/${discussionId}`)
}

/** Posts a reply. When the caller is the course instructor the server marks it as an instructor reply. */
export function replyToDiscussion(discussionId: string, content: string): Promise<unknown> {
  return api.post<unknown>(`/discussions/${discussionId}/reply`, { content })
}