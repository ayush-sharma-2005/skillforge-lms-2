import { Link, useParams } from 'react-router-dom'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Send } from 'lucide-react'
import { fetchPeerReview, submitPeerReview } from '../assignments/api'
import { getErrorMessage } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { Button } from '@/components/ui/Button'
import { buttonClasses } from '@/components/ui/buttonStyles'

export function PeerReviewDetailPage() {
  const { reviewId = '' } = useParams<{ reviewId: string }>()
  const queryClient = useQueryClient()
  const [score, setScore] = useState('')
  const [feedback, setFeedback] = useState('')

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['peer-review', reviewId],
    queryFn: () => fetchPeerReview(reviewId),
    enabled: Boolean(reviewId),
  })

  const submit = useMutation({
    mutationFn: () => submitPeerReview(reviewId, Number(score), feedback),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['peer-review', reviewId] })
      void queryClient.invalidateQueries({ queryKey: ['peer-reviews'] })
    },
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-56 rounded-2xl" />
      </div>
    )
  }

  if (error) {
    return <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />
  }

  const review = data?.review
  if (!review) return null

  const isSubmitted = review.status === 'submitted'

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/peer-reviews" className={buttonClasses({ variant: 'ghost', size: 'sm' })}>
          <ArrowLeft className="size-4" />
          Back to Peer Reviews
        </Link>
      </div>

      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Peer Review #{reviewId.slice(-6)}
        </h1>
        <Badge tone={isSubmitted ? 'success' : 'warning'}>{review.status}</Badge>
      </div>

      {isSubmitted && review.feedback && (
        <Card>
          <CardHeader>
            <CardTitle>Your Submitted Feedback</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm text-foreground">{review.feedback}</p>
            {review.score !== undefined && (
              <p className="text-sm text-muted">Score given: {review.score}</p>
            )}
          </CardContent>
        </Card>
      )}

      {!isSubmitted && (
        <Card>
          <CardHeader>
            <CardTitle>Submit Your Review</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-medium text-foreground" htmlFor="score">
                Score (0–100)
              </label>
              <input
                id="score"
                type="number"
                min={0}
                max={100}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                value={score}
                onChange={(e) => setScore(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-foreground" htmlFor="feedback">
                Feedback
              </label>
              <textarea
                id="feedback"
                className="w-full min-h-[120px] resize-y rounded-lg border border-border bg-surface p-3 text-sm text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/40"
                placeholder="Provide constructive feedback…"
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
              />
            </div>
            {submit.error && (
              <p className="text-sm text-danger">{getErrorMessage(submit.error)}</p>
            )}
            {submit.isSuccess && (
              <p className="text-sm text-success">Review submitted!</p>
            )}
            <Button
              onClick={() => submit.mutate()}
              loading={submit.isPending}
              disabled={!score || !feedback.trim()}
            >
              <Send className="size-4" />
              Submit Review
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
