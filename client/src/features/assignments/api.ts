import { api } from '@/lib/api'
import type { Assignment, Submission, PeerReview, Certificate } from './types'

// The server wraps everything as { success, data }, and api.get() already unwraps `data`.
// These helpers turn the server's shapes/field names into the shapes the pages use.
type Ref = string | { _id: string } | null | undefined
const idOf = (ref: Ref): string => (ref && typeof ref === 'object' ? String(ref._id) : String(ref ?? ''))

interface ServerAssignment extends Omit<Assignment, 'courseId' | 'type' | 'allowPeerReview'> {
  course?: Ref
  assignmentType?: 'text' | 'code' | 'mcq'
  isPeerReviewEnabled?: boolean
}

interface ServerSubmission
  extends Omit<Submission, 'assignmentId' | 'studentId' | 'score' | 'feedback' | 'aiEvaluation' | 'plagiarismScore' | 'status'> {
  assignment?: Ref
  student?: Ref
  status?: 'submitted' | 'under_review' | 'graded'
  grade?: { score: number; feedback?: string }
  aiEvaluation?: {
    suggestedScore?: number
    feedback?: string
    rubricScores?: { criterion: string; score: number; feedback?: string }[]
  }
  similarityReport?: { highestScore?: number; flaggedForReview?: boolean }
}

function toAssignment(a: ServerAssignment): Assignment {
  return {
    ...a,
    courseId: idOf(a.course),
    type: a.assignmentType ?? 'text',
    allowPeerReview: Boolean(a.isPeerReviewEnabled),
  }
}

function toSubmission(s: ServerSubmission): Submission {
  const { assignment, student, grade, aiEvaluation, similarityReport, status, ...rest } = s
  return {
    ...rest,
    assignmentId: idOf(assignment),
    studentId: idOf(student),
    // under_review is shown as "Submitted"; a plagiarism flag is shown as "Flagged"
    status: status === 'graded' ? 'graded' : similarityReport?.flaggedForReview ? 'flagged' : 'submitted',
    score: grade?.score,
    feedback: grade?.feedback,
    plagiarismScore: similarityReport?.highestScore,
    // The server's AI result has no "suggestions" list; build one from the rubric feedback
    aiEvaluation: aiEvaluation
      ? {
          score: aiEvaluation.suggestedScore ?? 0,
          feedback: aiEvaluation.feedback ?? '',
          suggestions: (aiEvaluation.rubricScores ?? [])
            .filter((r) => r.feedback)
            .map((r) => `${r.criterion}: ${r.feedback}`),
        }
      : undefined,
  }
}

export async function fetchCourseAssignments(courseId: string): Promise<{ assignments: Assignment[] }> {
  const list = await api.get<ServerAssignment[]>(`/assignments/course/${courseId}`)
  return { assignments: (list ?? []).map(toAssignment) }
}

/** One assignment plus the logged-in student's own submission (null if none yet). */
export async function fetchAssignment(
  id: string,
): Promise<{ assignment: Assignment; submission: Submission | null }> {
  const res = await api.get<{ assignment: ServerAssignment; mySubmission: ServerSubmission | null }>(`/assignments/${id}`)
  return {
    assignment: toAssignment(res.assignment),
    submission: res.mySubmission ? toSubmission(res.mySubmission) : null,
  }
}

export async function submitAssignment(id: string, content: string): Promise<{ submission: Submission }> {
  const res = await api.post<ServerSubmission>(`/assignments/${id}/submit`, { content })
  return { submission: toSubmission(res) }
}

/** Submits MCQ answers; the server grades them instantly and returns the result. */
export async function submitQuizAnswers(
  id: string,
  answers: { questionId: string; selectedIndex: number }[],
): Promise<{ submission: Submission }> {
  const res = await api.post<ServerSubmission>(`/assignments/${id}/submit`, { answers })
  return { submission: toSubmission(res) }
}

/** Takes a SUBMISSION id (not an assignment id). */
export async function fetchSubmissionDetail(submissionId: string): Promise<{ submission: Submission }> {
  const res = await api.get<ServerSubmission>(`/assignments/submissions/${submissionId}`)
  return { submission: toSubmission(res) }
}

export async function gradeSubmission(
  submissionId: string,
  score: number,
  feedback: string,
): Promise<{ submission: Submission }> {
  return api.post<{ submission: Submission }>(`/assignments/submissions/${submissionId}/grade`, { score, feedback })
}

export async function fetchMyAssignedReviews(): Promise<{ reviews: PeerReview[] }> {
  return api.get<{ reviews: PeerReview[] }>('/peer-reviews/assigned')
}

export async function fetchPeerReview(id: string): Promise<{ review: PeerReview }> {
  return api.get<{ review: PeerReview }>(`/peer-reviews/${id}`)
}

export async function submitPeerReview(
  id: string,
  score: number,
  feedback: string,
): Promise<{ review: PeerReview }> {
  return api.post<{ review: PeerReview }>(`/peer-reviews/${id}/review`, { score, feedback })
}

export async function addCodeComment(
  id: string,
  lineNumber: number,
  comment: string,
): Promise<{ review: PeerReview }> {
  return api.post<{ review: PeerReview }>(`/peer-reviews/${id}/comments`, { lineNumber, comment })
}

/** What the server really sends for a certificate (the course/student may be populated). */
interface ServerCertificate {
  _id: string
  verificationId: string
  course?: string | { _id: string; title?: string }
  student?: string | { _id: string; name?: string }
  issuedAt: string
  expiresAt?: string
  status: 'active' | 'renewed' | 'expired' | 'revoked'
  metadata?: { studentName?: string; courseTitle?: string }
}

function certRefId(value: string | { _id: string } | undefined): string {
  if (!value) return ''
  return typeof value === 'string' ? value : value._id
}

export function toCertificate(raw: ServerCertificate): Certificate {
  const course = typeof raw.course === 'object' ? raw.course : undefined
  const student = typeof raw.student === 'object' ? raw.student : undefined
  return {
    _id: raw._id,
    courseId: certRefId(raw.course),
    courseTitle: raw.metadata?.courseTitle ?? course?.title ?? 'Course',
    studentId: certRefId(raw.student),
    studentName: raw.metadata?.studentName ?? student?.name ?? '',
    issuedAt: raw.issuedAt,
    expiresAt: raw.expiresAt,
    verificationId: raw.verificationId,
    // "renewed" is still a valid certificate
    status: raw.status === 'renewed' ? 'active' : raw.status,
  }
}

export async function fetchMyCertificates(): Promise<{ certificates: Certificate[] }> {
  // The server sends a plain array in `data`.
  const raw = await api.get<ServerCertificate[] | { certificates?: ServerCertificate[] }>('/certificates/my-certificates')
  const list = Array.isArray(raw) ? raw : (raw?.certificates ?? [])
  return { certificates: list.map(toCertificate) }
}

/** Creates the certificate for a finished course (or returns the one that already exists). */
export async function issueCertificate(courseId: string): Promise<Certificate> {
  const raw = await api.post<ServerCertificate>('/certificates/issue', { courseId })
  return toCertificate(raw)
}

export async function verifyCertificate(
  verificationId: string,
): Promise<{ isValid: boolean; certificate?: Certificate }> {
  // Valid certificate: the server puts the certificate itself in `data`.
  // Revoked / expired: there is no `data`, so we get the whole body with isValid=false.
  const raw = await api.get<
    ServerCertificate & { isValid?: boolean; metadata?: ServerCertificate['metadata'] }
  >(`/certificates/verify/${encodeURIComponent(verificationId)}`)

  if (typeof raw?.isValid === 'boolean') return { isValid: raw.isValid }
  return { isValid: true, certificate: toCertificate(raw) }
}
