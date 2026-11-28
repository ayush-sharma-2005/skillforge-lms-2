import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Star, MessageSquarePlus, Trash2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { EmptyState, Skeleton } from '@/components/ui/Feedback'
import { useAuth } from '@/context/AuthContext'
import { formatRelative } from '@/lib/format'
import { fetchCourseReviews, createCourseReview, deleteCourseReview, type CourseReview } from './api'

interface ReviewsSectionProps {
  courseId: string
  isEnrolled: boolean
}

export function ReviewsSection({ courseId, isEnrolled }: ReviewsSectionProps) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [showForm, setShowForm] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['course-reviews', courseId],
    queryFn: () => fetchCourseReviews(courseId),
    enabled: Boolean(courseId),
  })

  const createMutation = useMutation({
    mutationFn: () => createCourseReview(courseId, { rating, comment }),
    onSuccess: () => {
      setComment('')
      setShowForm(false)
      queryClient.invalidateQueries({ queryKey: ['course-reviews', courseId] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (reviewId: string) => deleteCourseReview(reviewId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course-reviews', courseId] })
    },
  })

  const reviews = data?.reviews ?? []
  const average = data?.averageRating ?? 0
  const total = data?.totalReviews ?? 0

  return (
    <div className="space-y-6">
      {/* Top summary bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-6 shadow-soft">
        <div className="flex items-center gap-4">
          <div className="text-center">
            <p className="text-4xl font-extrabold text-foreground">{average.toFixed(1)}</p>
            <div className="mt-1 flex items-center justify-center gap-0.5 text-warning">
              {Array.from({ length: 5 }, (_, i) => (
                <Star
                  key={i}
                  className={`size-4 ${i < Math.round(average) ? 'fill-warning' : 'text-border-strong'}`}
                />
              ))}
            </div>
            <p className="mt-1 text-xs text-muted">{total} {total === 1 ? 'review' : 'reviews'}</p>
          </div>

          <div className="hidden sm:block h-12 w-px bg-border" />

          <div className="hidden sm:block space-y-1 text-xs text-muted">
            <p>• Verified student feedback only</p>
            <p>• 1 review per enrolled student</p>
          </div>
        </div>

        {isEnrolled && user?.role === 'student' && !showForm && (
          <Button size="sm" onClick={() => setShowForm(true)}>
            <MessageSquarePlus className="size-4" /> Write a Review
          </Button>
        )}
      </div>

      {/* Write review form */}
      {showForm && (
        <Card className="border-primary/30 p-5 shadow-soft">
          <CardContent className="p-0 space-y-4">
            <h4 className="font-semibold text-foreground">Leave your feedback</h4>

            {/* Star selector */}
            <div className="flex items-center gap-1">
              <span className="text-sm text-muted mr-2">Your rating:</span>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1 focus:outline-none"
                >
                  <Star
                    className={`size-6 transition-colors ${
                      star <= rating ? 'fill-warning text-warning' : 'text-border-strong'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 text-sm font-bold text-foreground">{rating} / 5</span>
            </div>

            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What did you think of the course content, pacing, and instructor clarity?"
              className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground focus:outline-none"
            />

            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => createMutation.mutate()}
                disabled={createMutation.isPending || comment.trim().length < 3}
              >
                {createMutation.isPending ? 'Submitting…' : 'Post Review'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Reviews list */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={<Star className="size-8" />}
          title="No reviews yet"
          description="Be the first enrolled student to share your learning experience!"
        />
      ) : (
        <div className="space-y-3">
          {reviews.map((r: CourseReview) => {
            const isAuthor = user?.id === r.student._id
            return (
              <div
                key={r._id}
                className="rounded-2xl border border-border bg-surface p-5 shadow-soft transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground text-sm">{r.student.name}</span>
                      <span className="text-xs text-muted">• {formatRelative(r.createdAt)}</span>
                    </div>

                    <div className="flex items-center gap-0.5 text-warning">
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star
                          key={i}
                          className={`size-3.5 ${i < r.rating ? 'fill-warning' : 'text-border-strong'}`}
                        />
                      ))}
                    </div>
                  </div>

                  {isAuthor && (
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('Delete your review?')) {
                          deleteMutation.mutate(r._id)
                        }
                      }}
                      className="text-muted hover:text-danger transition-colors p-1"
                      title="Delete review"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>

                <p className="mt-3 text-sm text-foreground/90 leading-relaxed">{r.comment}</p>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
