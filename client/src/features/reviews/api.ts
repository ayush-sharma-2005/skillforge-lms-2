import { api } from '@/lib/api'

export interface CourseReview {
  _id: string
  rating: number
  comment: string
  createdAt: string
  student: {
    _id: string
    name: string
  }
}

export interface CourseReviewsResponse {
  totalReviews: number
  averageRating: number
  reviews: CourseReview[]
}

export function fetchCourseReviews(courseId: string): Promise<CourseReviewsResponse> {
  return api.get<CourseReviewsResponse>(`/reviews/${courseId}`)
}

export function createCourseReview(
  courseId: string,
  payload: { rating: number; comment: string },
): Promise<{ review: CourseReview }> {
  return api.post<{ review: CourseReview }>(`/reviews/${courseId}`, payload)
}

export function deleteCourseReview(reviewId: string): Promise<{ success: boolean }> {
  return api.del<{ success: boolean }>(`/reviews/${reviewId}`)
}
