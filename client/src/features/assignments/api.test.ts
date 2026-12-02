import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }))
vi.mock('@/lib/api', () => ({ api: { get: mocks.get, post: mocks.post } }))

import { fetchAssignment, fetchCourseAssignments, submitAssignment } from './api'

const serverAssignment = {
  _id: 'a1',
  title: 'Essay',
  description: 'Write',
  course: 'c1',
  assignmentType: 'code',
  isPeerReviewEnabled: true,
  maxScore: 10,
  isPublished: true,
}

describe('assignments api (server shape -> page shape)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('wraps the plain list the server sends and maps field names', async () => {
    mocks.get.mockResolvedValue([serverAssignment])
    const { assignments } = await fetchCourseAssignments('c1')
    expect(assignments).toHaveLength(1)
    expect(assignments[0]).toMatchObject({ _id: 'a1', courseId: 'c1', type: 'code', allowPeerReview: true })
  })

  it('returns an empty list instead of crashing when nothing comes back', async () => {
    mocks.get.mockResolvedValue(undefined)
    expect((await fetchCourseAssignments('c1')).assignments).toEqual([])
  })

  it('returns the student submission that comes with the assignment', async () => {
    mocks.get.mockResolvedValue({
      assignment: serverAssignment,
      mySubmission: { _id: 's1', assignment: 'a1', student: { _id: 'u1' }, content: 'hi', submittedAt: 'now', status: 'submitted' },
    })
    const res = await fetchAssignment('a1')
    expect(res.assignment.courseId).toBe('c1')
    expect(res.submission).toMatchObject({ _id: 's1', assignmentId: 'a1', studentId: 'u1' })
  })

  it('has no submission when the student has not submitted yet', async () => {
    mocks.get.mockResolvedValue({ assignment: serverAssignment, mySubmission: null })
    expect((await fetchAssignment('a1')).submission).toBeNull()
  })

  it('maps the submission returned after submitting', async () => {
    mocks.post.mockResolvedValue({ _id: 's2', assignment: 'a1', student: 'u1', content: 'x', submittedAt: 'now', status: 'submitted' })
    const { submission } = await submitAssignment('a1', 'x')
    expect(submission).toMatchObject({ _id: 's2', assignmentId: 'a1', studentId: 'u1' })
  })

  it('maps grade, AI result and similarity report without crashing the page', async () => {
    mocks.get.mockResolvedValue({
      assignment: serverAssignment,
      mySubmission: {
        _id: 's3',
        assignment: 'a1',
        student: 'u1',
        content: 'x',
        submittedAt: 'now',
        status: 'graded',
        grade: { score: 80, feedback: 'Nice' },
        aiEvaluation: { suggestedScore: 70, feedback: 'ok', rubricScores: [{ criterion: 'Layout', score: 5, feedback: 'Use flexbox' }] },
        similarityReport: { highestScore: 12, flaggedForReview: false },
      },
    })
    const { submission } = await fetchAssignment('a1')
    expect(submission).toMatchObject({ status: 'graded', score: 80, feedback: 'Nice', plagiarismScore: 12 })
    expect(submission?.aiEvaluation).toEqual({ score: 70, feedback: 'ok', suggestions: ['Layout: Use flexbox'] })
  })

  it('always gives an AI suggestions array and flags plagiarism', async () => {
    mocks.post.mockResolvedValue({
      _id: 's4',
      assignment: 'a1',
      student: 'u1',
      content: 'x',
      submittedAt: 'now',
      status: 'under_review',
      aiEvaluation: { suggestedScore: 60, feedback: 'hm' },
      similarityReport: { highestScore: 90, flaggedForReview: true },
    })
    const { submission } = await submitAssignment('a1', 'x')
    expect(submission.status).toBe('flagged')
    expect(submission.aiEvaluation?.suggestions).toEqual([])
  })
})
