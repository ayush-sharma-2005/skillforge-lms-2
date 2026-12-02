import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }))
vi.mock('@/lib/api', () => ({ api: { get: mocks.get, post: mocks.post } }))

import { fetchAssignmentSubmissions, fetchSubmissionDetail, gradeSubmission } from './api'

const base = {
  _id: 's1',
  assignment: { _id: 'a1', title: 'Essay', maxScore: 100, similarityThreshold: 40, instructor: 'i1' },
  student: { _id: 'u1', name: 'Asha', email: 'a@x.com' },
  content: 'hello',
  submittedAt: '2026-12-02',
}

describe('instructor submissions api', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows the plagiarism score from similarityReport in the list', async () => {
    mocks.get.mockResolvedValue([
      { ...base, status: 'under_review', similarityReport: { highestScore: 62, flaggedForReview: true } },
      { ...base, _id: 's2', status: 'under_review', similarityReport: { highestScore: 5, flaggedForReview: false } },
    ])
    const { submissions, count } = await fetchAssignmentSubmissions('a1')
    expect(count).toBe(2)
    expect(submissions[0]).toMatchObject({ plagiarismScore: 62, status: 'flagged' })
    expect(submissions[1]).toMatchObject({ plagiarismScore: 5, status: 'submitted' })
  })

  it('keeps "Not run yet" (undefined) when there is no report', async () => {
    mocks.get.mockResolvedValue({ ...base, status: 'under_review' })
    const sub = await fetchSubmissionDetail('s1')
    expect(sub.plagiarismScore).toBeUndefined()
    expect(sub.status).toBe('submitted')
  })

  it('keeps graded status and score after grading', async () => {
    mocks.post.mockResolvedValue({
      ...base,
      status: 'graded',
      grade: { score: 88, feedback: 'ok', gradedBy: 'i1', gradedAt: 'now' },
      similarityReport: { highestScore: 12 },
    })
    const sub = await gradeSubmission('s1', { score: 88 })
    expect(sub).toMatchObject({ status: 'graded', plagiarismScore: 12 })
    expect(sub.grade?.score).toBe(88)
  })
})
