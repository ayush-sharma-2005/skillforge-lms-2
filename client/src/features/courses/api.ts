import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { openCheckout } from '@/lib/razorpay'
import type {
  CompleteLessonResponse,
  CourseListResponse,
  CourseLevel,
  CourseProgressDetail,
  CourseResponse,
  CourseSort,
  EnrollResponse,
  Enrollment,
  PaymentOrder,
  LessonListResponse,
  Section,
} from '@/types'

export interface CatalogFilters {
  page: number
  search: string
  category: string
  level: CourseLevel | ''
  sort: CourseSort
}

export const PAGE_SIZE = 9

export function useCourses(filters: CatalogFilters) {
  return useQuery({
    queryKey: ['courses', 'list', filters],
    queryFn: ({ signal }) =>
      api.get<CourseListResponse>(
        '/courses',
        {
          page: filters.page,
          limit: PAGE_SIZE,
          search: filters.search || undefined,
          category: filters.category || undefined,
          level: filters.level || undefined,
          sort: filters.sort,
        },
        signal,
      ),
    // Keep the old grid on screen while the next page or filter loads.
    placeholderData: keepPreviousData,
  })
}

/** The server has no categories endpoint, so derive them from the published courses. */
export function useCategories() {
  return useQuery({
    queryKey: ['courses', 'categories'],
    staleTime: 5 * 60_000,
    queryFn: async ({ signal }) => {
      const data = await api.get<CourseListResponse>('/courses', { limit: 100 }, signal)
      return [...new Set(data.courses.map((c) => c.category))].sort((a, b) => a.localeCompare(b))
    },
  })
}

/** Titles and categories of the published courses, used for search suggestions. */
export function useCatalogIndex() {
  return useQuery({
    queryKey: ['courses', 'index'],
    staleTime: 5 * 60_000,
    queryFn: async ({ signal }) => {
      const data = await api.get<CourseListResponse>('/courses', { limit: 100 }, signal)
      return data.courses.map((c) => ({ id: c._id, title: c.title, category: c.category }))
    },
  })
}

export function useCourse(courseId: string | undefined, lang?: string) {
  return useQuery({
    queryKey: ['courses', 'detail', courseId, lang ?? null],
    enabled: Boolean(courseId),
    queryFn: ({ signal }) => api.get<CourseResponse>(`/courses/${courseId}`, { lang }, signal).then((d) => d.course),
  })
}

export function useMyEnrollments() {
  return useQuery({
    queryKey: ['enrollments', 'mine'],
    queryFn: () => api.get<{ enrollments: Enrollment[] }>('/enrollments/my-enrollments').then((d) => d.enrollments),
  })
}

export function useCourseLessons(courseId: string | undefined, enabled: boolean, lang?: string) {
  return useQuery({
    queryKey: ['lessons', courseId, lang ?? null],
    enabled: Boolean(courseId) && enabled,
    queryFn: ({ signal }) =>
      api.get<LessonListResponse>(`/lessons/course/${courseId}`, { lang }, signal).then((d) => d.lessons),
  })
}

/** Chapters of a course. If this fails, the lesson list simply shows without chapters. */
export function useCourseSections(courseId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['sections', courseId],
    enabled: Boolean(courseId) && enabled,
    retry: false,
    queryFn: ({ signal }) =>
      api.get<{ sections: Section[] }>(`/sections/course/${courseId}`, undefined, signal).then((d) => d.sections),
  })
}

export function useCourseProgress(courseId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ['progress', courseId],
    enabled: Boolean(courseId) && enabled,
    queryFn: () => api.get<CourseProgressDetail>(`/progress/${courseId}`),
  })
}

export function useEnroll(courseId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => api.post<EnrollResponse>(`/enrollments/${courseId}`),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['enrollments'] }),
        queryClient.invalidateQueries({ queryKey: ['student'] }),
        queryClient.invalidateQueries({ queryKey: ['lessons', courseId] }),
        queryClient.invalidateQueries({ queryKey: ['progress', courseId] }),
      ])
    },
  })
}

export function useCompleteLesson(courseId: string, lessonId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => api.post<CompleteLessonResponse>(`/progress/${courseId}/lessons/${lessonId}/complete`),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['progress', courseId] }),
        queryClient.invalidateQueries({ queryKey: ['student'] }),
      ])
    },
  })
}

export type PaymentOutcome = 'paid' | 'dismissed'

/** Creates a Razorpay order, opens the popup, then asks the server to verify the payment. */
export function usePayForCourse(courseId: string, customer?: { name?: string; email?: string }, courseTitle?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (): Promise<PaymentOutcome> => {
      const order = await api.post<PaymentOrder>(`/enrollments/${courseId}/payment/order`)

      // Demo mode (server has PAYMENT_MODE=demo): no Razorpay, just simulate the payment.
      if (order.mode === 'demo') {
        const ok = window.confirm(
          `DEMO MODE: no real money will be charged.\n\nSimulate a successful payment of ${order.amount}?`,
        )
        if (!ok) return 'dismissed'
        await api.post(`/enrollments/${courseId}/payment/demo`)
        return 'paid'
      }

      const result = await openCheckout({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: 'SkillForge LMS',
        description: courseTitle,
        prefill: customer,
        theme: { color: '#4E3B2E' },
      })

      if (result.status === 'dismissed') return 'dismissed'
      if (result.status === 'failed') throw new Error(result.message)

      await api.post(`/enrollments/${courseId}/payment/verify`, result.response)
      return 'paid'
    },
    onSuccess: async (outcome) => {
      if (outcome !== 'paid') return
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['enrollments'] }),
        queryClient.invalidateQueries({ queryKey: ['student'] }),
        queryClient.invalidateQueries({ queryKey: ['lessons', courseId] }),
        queryClient.invalidateQueries({ queryKey: ['progress', courseId] }),
      ])
    },
  })
}