export interface QuizQuestion {
  _id: string
  text: string
  options: string[]
  points: number
}

export interface QuizAnswerResult {
  questionId: string
  selectedIndex: number
  correctIndex: number
  isCorrect: boolean
  pointsAwarded: number
}

export interface Assignment {
  _id: string
  title: string
  description: string
  courseId: string
  dueDate?: string
  maxScore: number
  type: 'text' | 'code' | 'file' | 'mcq'
  questions?: QuizQuestion[]
  allowPeerReview: boolean
  isPublished: boolean
}

export interface Submission {
  _id: string
  assignmentId: string
  studentId: string
  content: string
  submittedAt: string
  score?: number
  feedback?: string
  aiEvaluation?: {
    score: number
    feedback: string
    suggestions: string[]
  }
  plagiarismScore?: number
  answers?: QuizAnswerResult[]
  status: 'submitted' | 'graded' | 'flagged'
}

export interface PeerReview {
  _id: string
  assignmentId: string
  submissionId: string
  reviewerId: string
  score?: number
  feedback?: string
  codeComments: {
    lineNumber: number
    comment: string
    createdAt: string
  }[]
  status: 'assigned' | 'submitted'
  assignedAt: string
  submittedAt?: string
}

export interface Certificate {
  _id: string
  courseId: string
  courseTitle: string
  studentId: string
  studentName: string
  issuedAt: string
  expiresAt?: string
  verificationId: string
  status: 'active' | 'expired' | 'revoked'
  renewalUrl?: string
}
