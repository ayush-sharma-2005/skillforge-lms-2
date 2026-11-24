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
