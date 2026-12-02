// Instructor-specific API response shapes.

export interface InstructorDashboard {
  totalCourses: number
  totalStudents: number
  totalRevenue: number
  courses: InstructorCourse[]
}

export interface InstructorCourse {
  courseId: string
  title: string
  thumbnail?: string
  totalEnrollments: number
  completionRate: number
  averageProgress: number
  revenue: number
  isPublished: boolean
}

export interface CourseAnalytics {
  courseId: string
  title: string
  totalEnrollments: number
  activeStudents: number
  completionRate: number
  dropOffRate: number
  averageProgress: number
  lessonStats: LessonStat[]
  enrollmentTrend: TrendPoint[]
}

export interface LessonStat {
  lessonId: string
  title: string
  completionCount: number
  completionRate: number
  order: number
}

export interface TrendPoint {
  date: string
  count: number
}

export interface CourseStudent {
  userId: string
  name: string
  email: string
  enrolledAt: string
  progress: number
  lastActiveAt: string | null
}

// ── Course Versioning & Diff ──────────────────────────────────────

export interface CourseVersion {
  id: string
  version: string
  versionNumber: number
  changelog: string
  isCurrent: boolean
  createdAt: string
  createdBy: {
    _id: string
    name: string
    role: string
  }
}

export interface VersionDiffMetadata {
  from: string | number
  to: string | number
}

export interface VersionDiffLesson {
  lessonId: string
  title: string
  duration?: number
  order?: number
}

export interface VersionModifiedLesson {
  lessonId: string
  title: string
  changes: Record<string, { from: unknown; to: unknown }>
}

export interface VersionDiffReport {
  fromVersion: {
    id: string
    version: string
    versionNumber: number
  }
  toVersion: {
    id: string
    version: string
    versionNumber: number
  }
  diff: {
    metadataChanges: Record<string, VersionDiffMetadata>
    addedLessonsCount: number
    addedLessons: VersionDiffLesson[]
    removedLessonsCount: number
    removedLessons: VersionDiffLesson[]
    modifiedLessonsCount: number
    modifiedLessons: VersionModifiedLesson[]
  }
}

// ── Assignment & Submission Review ─────────────────────────────────

export interface AssignmentRubric {
  criterion: string
  maxPoints: number
  description?: string
}

export interface McqQuestion {
  _id?: string
  text: string
  options: string[]
  correctIndex: number
  points: number
}

export interface InstructorAssignment {
  _id: string
  course: string
  lesson?: { _id: string; title: string }
  title: string
  description: string
  assignmentType: 'text' | 'code' | 'file' | 'mcq'
  allowedLanguages?: string[]
  dueDate: string
  maxScore: number
  rubrics?: AssignmentRubric[]
  questions?: McqQuestion[]
  similarityThreshold: number
  isPeerReviewEnabled: boolean
  peerReviewsPerSubmission: number
  peerReviewDeadline?: string
  aiEvaluationEnabled: boolean
  isPublished: boolean
  createdAt: string
}

export interface SubmissionAiEvaluation {
  suggestedScore: number
  confidence: number
  feedback: string
  rubricScores: { criterion: string; score: number; comment?: string }[]
  suggestions: string[]
  status: 'pending' | 'approved' | 'overridden'
}

export interface SubmissionGrade {
  score: number
  feedback: string
  rubricScores?: { criterion: string; score: number }[]
  gradedBy: string
  gradedAt: string
}

export interface InstructorSubmissionDetail {
  _id: string
  assignment: {
    _id: string
    title: string
    maxScore: number
    rubrics?: AssignmentRubric[]
    similarityThreshold: number
    instructor: string
  }
  student: {
    _id: string
    name: string
    email: string
  }
  content: string
  submittedAt: string
  status: 'submitted' | 'graded' | 'flagged'
  plagiarismScore?: number
  aiEvaluation?: SubmissionAiEvaluation
  grade?: SubmissionGrade
}

export interface SubmissionsListResponse {
  submissions: InstructorSubmissionDetail[]
  count: number
}
