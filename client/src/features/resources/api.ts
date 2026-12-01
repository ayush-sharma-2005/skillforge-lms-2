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

interface DownloadInfo {
  fileUrl: string
  title: string
  fileType: string
}

/**
 * 1) ask the server for a short-lived download token (checks enrollment),
 * 2) exchange the token for the file link (the server also counts the download),
 * 3) open that link so the browser downloads / shows the file.
 */
export async function downloadResource(resourceId: string): Promise<void> {
  const { downloadToken } = await api.post<{ downloadToken: string }>(`/resources/${resourceId}/download-token`)
  const file = await api.get<DownloadInfo>(`/resources/download/${downloadToken}`)

  const link = document.createElement('a')
  link.href = file.fileUrl
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.download = file.title
  document.body.appendChild(link)
  link.click()
  link.remove()
}