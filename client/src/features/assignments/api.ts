import { api } from '@/lib/api'
import type { Assignment, Submission, PeerReview, Certificate } from './types'

export async function fetchCourseAssignments(courseId: string): Promise<{ assignments: Assignment[] }> {
  return api.get<{ assignments: Assignment[] }>(`/assignments/course/${courseId}`)
}

export async function fetchAssignment(id: string): Promise<{ assignment: Assignment }> {
  return api.get<{ assignment: Assignment }>(`/assignments/${id}`)
}

export async function submitAssignment(id: string, content: string): Promise<{ submission: Submission }> {
  return api.post<{ submission: Submission }>(`/assignments/${id}/submit`, { content })
}

export async function fetchSubmissionDetail(submissionId: string): Promise<{ submission: Submission }> {
  return api.get<{ submission: Submission }>(`/assignments/submissions/${submissionId}`)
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

export async function fetchMyCertificates(): Promise<{ certificates: Certificate[] }> {
  return api.get<{ certificates: Certificate[] }>('/certificates/my-certificates')
}

export async function verifyCertificate(
  verificationId: string,
): Promise<{ isValid: boolean; certificate?: Certificate }> {
  return api.get<{ isValid: boolean; certificate?: Certificate }>(`/certificates/verify/${verificationId}`)
}
