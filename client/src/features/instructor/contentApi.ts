import { api } from '@/lib/api'

// ── Resources ─────────────────────────────────────────────────────

export interface CourseResource {
  _id: string
  title: string
  description?: string
  fileUrl: string
  fileSize: number
  fileType: string
  isDownloadable: boolean
  downloadCount: number
  lesson?: { _id: string; title: string; order?: number } | null
  createdAt: string
}

export interface ResourceInput {
  courseId: string
  lessonId?: string
  title: string
  description?: string
  fileUrl: string
  fileSize?: number
  fileType: string
  isDownloadable: boolean
}

export function fetchCourseResources(courseId: string): Promise<CourseResource[]> {
  return api.get<{ resources: CourseResource[] }>(`/resources/course/${courseId}`).then((d) => d.resources ?? [])
}

export function createResource(input: ResourceInput): Promise<unknown> {
  return api.post<unknown>('/resources', input)
}

export function updateResource(resourceId: string, body: { isDownloadable: boolean }): Promise<unknown> {
  return api.patch<unknown>(`/resources/${resourceId}`, body)
}

export function deleteResource(resourceId: string): Promise<unknown> {
  return api.del<unknown>(`/resources/${resourceId}`)
}

// ── Lesson accessibility & drip ───────────────────────────────────

export type DripType = 'none' | 'date' | 'enrollment_days'

export interface CaptionTrack {
  language: string
  label: string
  url: string
  isDefault?: boolean
}

export interface ContentLesson {
  _id: string
  title: string
  order: number
  dripType?: DripType
  unlockDate?: string | null
  unlockAfterDays?: number | null
  transcript?: string | null
  audioDescriptionUrl?: string | null
  captions?: CaptionTrack[]
}

export interface LessonContentUpdate {
  transcript?: string
  audioDescriptionUrl?: string
  captions?: CaptionTrack[]
  dripType?: DripType
  unlockDate?: string
  unlockAfterDays?: number
}

/** The server lists published lessons only. */
export function fetchContentLessons(courseId: string): Promise<ContentLesson[]> {
  return api.get<{ lessons: ContentLesson[] }>(`/lessons/course/${courseId}`).then((d) => d.lessons ?? [])
}

export function updateLessonContent(lessonId: string, body: LessonContentUpdate): Promise<unknown> {
  return api.patch<unknown>(`/lessons/${lessonId}`, body)
}

export interface AccessibilityAudit {
  courseId: string
  title: string
  totalLessons: number
  metrics: {
    captionsCoveragePercentage: number
    transcriptCoveragePercentage: number
    audioDescriptionPercentage: number
    hasThumbnailAltMetadata: boolean
  }
  compliance: {
    overallScore: number
    wcagLevel: string
    status: string
  }
}

export function fetchAccessibilityAudit(courseId: string): Promise<AccessibilityAudit> {
  return api.get<AccessibilityAudit>(`/lessons/courses/${courseId}/accessibility-audit`)
}
