import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { GitPullRequestArrow, Clock, CheckCircle2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { getErrorMessage } from '@/lib/api'
import { formatRelative } from '@/lib/format'
import { fetchMyAssignedReviews } from './api'
import type { PeerReview } from './types'

export function PeerReviewPage() {
  const [reviews, setReviews] = useState<PeerReview[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const { reviews: data } = await fetchMyAssignedReviews()
      setReviews(data)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 space-y-4">
        <Skeleton className="h-8 w-48 mb-6" />
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <ErrorState message={error} onRetry={load} />
      </div>
    )
  }

  const pending = reviews.filter((r) => r.status === 'assigned')
  const completed = reviews.filter((r) => r.status === 'submitted')

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-8">
      <h1 className="text-2xl font-bold text-foreground">Peer Reviews</h1>

      {/* Pending */}
      <section>
        <h2 className="text-base font-semibold text-foreground mb-3 flex items-center gap-2">
          <Clock size={16} className="text-warning" />
          Pending ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <EmptyState
            icon={<GitPullRequestArrow size={28} />}
            title="No pending reviews"
            description="You have no peer reviews to complete right now."
          />
        ) : (
          <div className="space-y-3">
            {pending.map((review) => (
              <ReviewCard key={review._id} review={review} />
            ))}
          </div>
        )}
      </section>

      {/* Completed */}
      {completed.length > 0 && (
        <section>
          <h2 className="text-base font-semibold text-foreground mb-3 flex items-center gap-2">
            <CheckCircle2 size={16} className="text-success" />
            Completed ({completed.length})
          </h2>
          <div className="space-y-3 opacity-80">
            {completed.map((review) => (
              <ReviewCard key={review._id} review={review} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function ReviewCard({ review }: { review: PeerReview }) {
  return (
    <Link to={`/peer-reviews/${review._id}`} className="block">
      <Card className="hover:border-border-strong transition-colors cursor-pointer">
        <CardContent className="p-4 flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <p className="font-medium text-foreground text-sm truncate">
              Assignment ID: <span className="font-mono text-xs text-muted">{review.assignmentId}</span>
            </p>
            <p className="text-xs text-muted">
              Submission: <span className="font-mono">{review.submissionId.slice(-8)}</span>
            </p>
            <p className="text-xs text-muted">
              Assigned {formatRelative(review.assignedAt)}
            </p>
            {review.submittedAt && (
              <p className="text-xs text-muted">
                Submitted {formatRelative(review.submittedAt)}
              </p>
            )}
          </div>
          <Badge tone={review.status === 'submitted' ? 'success' : 'warning'}>
            {review.status === 'submitted' ? 'Completed' : 'Pending'}
          </Badge>
        </CardContent>
      </Card>
    </Link>
  )
}
