import { api } from '@/lib/api'
import type { Course, Lesson } from '@/types'
import type {
  CourseAnalytics,
  CourseStudent,
  CourseVersion,
  InstructorAssignment,
  InstructorCourse,
  InstructorDashboard,
  InstructorSubmissionDetail,
  SubmissionsListResponse,
  VersionDiffReport,
} from './types'

// ── Overview & Analytics ──────────────────────────────────────────

/** What GET /api/instructors/dashboard really returns. */
interface ServerDashboard {
  summary?: { totalCourses?: number; totalEnrolledStudents?: number }
  courses?: {
    courseId: string
    title: string
    price?: number
    thumbnail?: string
    isPublished: boolean
    totalStudents?: number
  }[]
}

export async function fetchInstructorDashboard(): Promise<InstructorDashboard> {
  const raw = await api.get<ServerDashboard>('/instructors/dashboard')

  const courses: InstructorCourse[] = (raw.courses ?? []).map((c) => {
    const students = c.totalStudents ?? 0
    return {
      courseId: c.courseId,
      title: c.title,
      thumbnail: c.thumbnail,
      totalEnrollments: students,
      // The dashboard endpoint does not send these, so default them safely.
      completionRate: 0,
      averageProgress: 0,
      // Estimate: price x enrolled students.
      revenue: (c.price ?? 0) * students,
      isPublished: c.isPublished,
    }
  })

  return {
    totalCourses: raw.summary?.totalCourses ?? courses.length,
    totalStudents: raw.summary?.totalEnrolledStudents ?? 0,
    totalRevenue: courses.reduce((sum, c) => sum + c.revenue, 0),
    courses,
  }
}

/** What GET /api/instructors/analytics/courses/:id really returns. */
interface ServerCourseAnalytics {
  course?: { id: string; title: string; totalLessons?: number; totalEnrolled?: number }
  progressDistribution?: {
    notStarted: number
    inProgressLow: number
    inProgressMid: number
    nearCompletion: number
    completed: number
  }
  completionRate?: number
  funnel?: { lessonId: string; title: string; order: number; completions: number }[]
}

export async function fetchCourseAnalytics(courseId: string): Promise<CourseAnalytics> {
  const raw = await api.get<ServerCourseAnalytics>(`/instructors/analytics/courses/${courseId}`)

  const enrolled = raw.course?.totalEnrolled ?? 0
  const dist = raw.progressDistribution
  const completionRate = raw.completionRate ?? 0
  const funnel = raw.funnel ?? []
  const totalCompletions = funnel.reduce((sum, l) => sum + l.completions, 0)
  const possible = funnel.length * enrolled

  return {
    courseId,
    title: raw.course?.title ?? '',
    totalEnrollments: enrolled,
    // Students with any progress.
    activeStudents: dist ? dist.inProgressLow + dist.inProgressMid + dist.nearCompletion + dist.completed : 0,
    completionRate,
    dropOffRate: enrolled > 0 ? 100 - completionRate : 0,
    averageProgress: possible > 0 ? (totalCompletions / possible) * 100 : 0,
    lessonStats: funnel.map((l) => ({
      lessonId: l.lessonId,
      title: l.title,
      order: l.order,
      completionCount: l.completions,
      completionRate: enrolled > 0 ? (l.completions / enrolled) * 100 : 0,
    })),
    // The server has no per-course enrollment trend.
    enrollmentTrend: [],
  }
}

export function fetchOverviewAnalytics(): Promise<InstructorDashboard> {
  return api.get<InstructorDashboard>('/instructors/analytics/overview')
}

export function fetchCourseStudents(courseId: string): Promise<{ students: CourseStudent[] }> {
  return api.get<{ students: CourseStudent[] }>(`/instructors/courses/${courseId}/students`)
}

// ── Course Authoring ──────────────────────────────────────────────

export function fetchMyCourses(): Promise<{ courses: InstructorCourse[] }> {
  return api.get<{ courses: InstructorCourse[] }>('/courses/my-courses')
}

/** Owner's own course (drafts included). The public GET /courses/:id only returns published courses. */
export async function fetchOwnCourse(courseId: string): Promise<Course | null> {
  const res = await api.get<{ courses: Course[] }>('/courses/my-courses')
  return res.courses.find((c) => c._id === courseId) ?? null
}

export interface CreateCourseInput {
  title: string
  description: string
  shortDescription: string
  category: string
  level: 'beginner' | 'intermediate' | 'advanced'
  price: number
  language?: string
  requirements?: string[]
  learningOutcomes?: string[]
  thumbnail?: string
}

export function createCourse(input: CreateCourseInput): Promise<{ course: Course }> {
  return api.post<{ course: Course }>('/courses', input)
}

export function updateCourse(courseId: string, input: Partial<CreateCourseInput>): Promise<{ course: Course }> {
  return api.patch<{ course: Course }>(`/courses/${courseId}`, input)
}

export function toggleCoursePublish(courseId: string): Promise<{ course: Course }> {
  return api.patch<{ course: Course }>(`/courses/${courseId}/publish`)
}

export function deleteCourse(courseId: string): Promise<{ success: boolean }> {
  return api.del<{ success: boolean }>(`/courses/${courseId}`)
}

// ── Lesson Management ─────────────────────────────────────────────

export interface CreateLessonInput {
  title: string
  description?: string
  videoUrl?: string
  duration?: number
  order?: number
  transcript?: string
  isPublished?: boolean
}

export function createLesson(courseId: string, input: CreateLessonInput): Promise<{ lesson: Lesson }> {
  return api.post<{ lesson: Lesson }>(`/lessons/${courseId}`, input)
}

export function updateLesson(lessonId: string, input: Partial<CreateLessonInput>): Promise<{ lesson: Lesson }> {
  return api.patch<{ lesson: Lesson }>(`/lessons/${lessonId}`, input)
}

export function deleteLesson(lessonId: string): Promise<{ success: boolean }> {
  return api.del<{ success: boolean }>(`/lessons/${lessonId}`)
}

export function toggleLessonPublish(lessonId: string): Promise<{ lesson: Lesson }> {
  return api.patch<{ lesson: Lesson }>(`/lessons/${lessonId}/publish`)
}

export function reorderLessons(courseId: string, lessonIds: string[]): Promise<{ lessons: Lesson[] }> {
  return api.patch<{ lessons: Lesson[] }>(`/lessons/course/${courseId}/reorder`, { lessonIds })
}

// ── Course Versioning & Diff ──────────────────────────────────────

export function fetchCourseVersions(courseId: string): Promise<{ versions: CourseVersion[] }> {
  return api.get<{ versions: CourseVersion[] }>(`/course-versions/course/${courseId}`)
}

export function createCourseVersion(
  courseId: string,
  input: { version: string; changelog: string },
): Promise<{ courseVersion: CourseVersion }> {
  return api.post<{ courseVersion: CourseVersion }>(`/course-versions/course/${courseId}`, input)
}

export function compareCourseVersions(versionId1: string, versionId2: string): Promise<VersionDiffReport> {
  return api.get<VersionDiffReport>(`/course-versions/compare/${versionId1}/${versionId2}`)
}

// ── Assignment & Submission Review ─────────────────────────────────

export interface CreateAssignmentPayload {
  courseId: string
  lessonId?: string
  title: string
  description: string
  assignmentType?: 'text' | 'code' | 'mcq'
  questions?: { text: string; options: string[]; correctIndex: number; points: number }[]
  dueDate: string
  maxScore?: number
  rubrics?: { criterion: string; maxPoints: number; description?: string }[]
  similarityThreshold?: number
  isPeerReviewEnabled?: boolean
  peerReviewsPerSubmission?: number
  aiEvaluationEnabled?: boolean
  isPublished?: boolean
}

export function fetchInstructorAssignments(courseId: string): Promise<InstructorAssignment[]> {
  return api.get<InstructorAssignment[]>(`/assignments/course/${courseId}`)
}

export function createAssignment(input: CreateAssignmentPayload): Promise<InstructorAssignment> {
  return api.post<InstructorAssignment>('/assignments', input)
}

/** What the server really sends: the plagiarism result lives in `similarityReport`. */
type ServerSubmission = Omit<InstructorSubmissionDetail, 'status' | 'plagiarismScore'> & {
  status: 'submitted' | 'under_review' | 'graded' | 'flagged'
  similarityReport?: { highestScore?: number; flaggedForReview?: boolean }
}

function toInstructorSubmission(s: ServerSubmission): InstructorSubmissionDetail {
  const { similarityReport, status, ...rest } = s
  return {
    ...rest,
    // under_review is shown as "submitted"; a plagiarism flag is shown as "flagged"
    status: status === 'graded' ? 'graded' : similarityReport?.flaggedForReview ? 'flagged' : 'submitted',
    // undefined (no report yet) keeps showing "Not run yet"
    plagiarismScore: similarityReport?.highestScore,
  }
}

export async function fetchAssignmentSubmissions(assignmentId: string): Promise<SubmissionsListResponse> {
  // The server responds with { success, count, data: Submission[] } and the api client
  // unwraps `data`, so we receive the array itself, not { submissions, count }.
  const result = await api.get<ServerSubmission[] | { submissions: ServerSubmission[]; count: number }>(
    `/assignments/${assignmentId}/submissions`,
  )
  const list = Array.isArray(result) ? result : (result?.submissions ?? [])
  return { submissions: list.map(toInstructorSubmission), count: list.length }
}

export async function fetchSubmissionDetail(submissionId: string): Promise<InstructorSubmissionDetail> {
  return toInstructorSubmission(await api.get<ServerSubmission>(`/assignments/submissions/${submissionId}`))
}

export async function gradeSubmission(
  submissionId: string,
  payload: {
    score?: number
    feedback?: string
    useAiScore?: boolean
    rubricScores?: { criterion: string; score: number }[]
  },
): Promise<InstructorSubmissionDetail> {
  const res = await api.post<ServerSubmission>(`/assignments/submissions/${submissionId}/grade`, payload)
  return toInstructorSubmission(res)
}

export function triggerPlagiarismCheck(submissionId: string): Promise<{ success: boolean; similarityScore: number }> {
  return api.post<{ success: boolean; similarityScore: number }>(
    `/assignments/submissions/${submissionId}/plagiarism-check`,
  )
}

export function triggerAiEvaluation(submissionId: string): Promise<{ success: boolean; evaluation: unknown }> {
  return api.post<{ success: boolean; evaluation: unknown }>(
    `/assignments/submissions/${submissionId}/ai-evaluation`,
  )
}
