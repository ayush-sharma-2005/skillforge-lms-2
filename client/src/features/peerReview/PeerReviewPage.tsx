import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ClipboardList } from 'lucide-react'
import { fetchMyAssignedReviews } from '../assignments/api'
import { getErrorMessage } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { buttonClasses } from '@/components/ui/buttonStyles'

export function PeerReviewPage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['peer-reviews'],
    queryFn: fetchMyAssignedReviews,
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-56" />
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-36 rounded-2xl" />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />
  }

  const reviews = data?.reviews ?? []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Peer Reviews</h1>
        <p className="mt-1 text-sm text-muted">Review your peers' submissions and give constructive feedback.</p>
      </div>

      {reviews.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="size-7" />}
          title="No reviews assigned"
          description="You have no peer reviews to complete right now. Check back after submitting your assignments."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {reviews.map((review) => (
            <Card key={review._id}>
              <CardHeader className="flex flex-row items-start justify-between gap-2">
                <CardTitle className="text-base">Review #{review._id.slice(-6)}</CardTitle>
                <Badge tone={review.status === 'submitted' ? 'success' : 'warning'}>
                  {review.status}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted">
                  Assigned {new Date(review.assignedAt).toLocaleDateString()}
                </p>
                <Link to={`/peer-reviews/${review._id}`} className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
                  {review.status === 'submitted' ? 'View Review' : 'Start Review'}
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
