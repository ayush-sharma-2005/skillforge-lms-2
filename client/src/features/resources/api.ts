import { api } from '@/lib/api'

export interface CourseResource {
  _id: string
  course: string
  lesson?: string
  title: string
  description?: string
  fileUrl: string
  fileSize: number
  fileType: string
  isDownloadable: boolean
  createdAt: string
}

export function fetchCourseResources(courseId: string): Promise<{ resources: CourseResource[] }> {
  return api.get<{ resources: CourseResource[] }>(`/resources/course/${courseId}`)
}

export function createResource(payload: {
  courseId: string
  lessonId?: string
  title: string
  description?: string
  fileUrl: string
  fileSize?: number
  fileType?: string
  isDownloadable?: boolean
}): Promise<{ resource: CourseResource }> {
  return api.post<{ resource: CourseResource }>('/resources', payload)
}

export function deleteResource(resourceId: string): Promise<{ success: boolean }> {
  return api.del<{ success: boolean }>(`/resources/${resourceId}`)
}

export async function downloadResource(resourceId: string): Promise<void> {
  const { token } = await api.post<{ token: string }>(`/resources/${resourceId}/download-token`)
  window.open(`/api/resources/download/${token}`, '_blank')
}
