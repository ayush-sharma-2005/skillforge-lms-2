import { api } from '@/lib/api'

export function createSection(courseId: string, title: string): Promise<unknown> {
  return api.post<unknown>(`/sections/course/${courseId}`, { title })
}

export function renameSection(sectionId: string, title: string): Promise<unknown> {
  return api.patch<unknown>(`/sections/${sectionId}`, { title })
}

export function deleteSection(sectionId: string): Promise<unknown> {
  return api.del<unknown>(`/sections/${sectionId}`)
}

/** `sectionIds` must contain every section of the course, in the new order. */
export function reorderSections(courseId: string, sectionIds: string[]): Promise<unknown> {
  return api.patch<unknown>(`/sections/course/${courseId}/reorder`, { sectionIds })
}

/** sectionId = null takes the lesson out of its chapter. */
export function assignLessonToSection(lessonId: string, sectionId: string | null): Promise<unknown> {
  return api.patch<unknown>(`/sections/lessons/${lessonId}`, { sectionId })
}
