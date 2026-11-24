import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Building2 } from 'lucide-react'
import { fetchOrganizations } from './api'
import { getErrorMessage } from '@/lib/api'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge, EmptyState, ErrorState, Progress, Skeleton } from '@/components/ui/Feedback'

function OrgCardSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </CardHeader>
      <CardContent className="pt-3">
        <Skeleton className="h-4 w-32 mb-3" />
        <Skeleton className="h-2 w-full" />
      </CardContent>
    </Card>
  )
}

export function OrgDashboardPage() {
  const navigate = useNavigate()
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['organizations'],
    queryFn: fetchOrganizations,
  })

  const orgs = data?.organizations ?? []

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Organizations</h1>
        <p className="mt-1 text-sm text-muted">Manage your organizations and their members.</p>
      </div>

      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <OrgCardSkeleton key={i} />
          ))}
        </div>
      )}

      {isError && (
        <ErrorState
          message={getErrorMessage(error)}
          onRetry={() => void refetch()}
        />
      )}

      {!isLoading && !isError && orgs.length === 0 && (
        <EmptyState
          icon={<Building2 className="size-7" />}
          title="No organizations found"
          description="There are no organizations to display yet."
        />
      )}

      {!isLoading && !isError && orgs.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {orgs.map((org) => {
            const seatPct = org.maxSeats > 0 ? (org.usedSeats / org.maxSeats) * 100 : 0
            return (
              <button
                key={org._id}
                type="button"
                onClick={() => navigate(`/org-admin/organizations/${org._id}`)}
                className="group text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl"
              >
                <Card className="transition-shadow duration-200 group-hover:shadow-md h-full">
                  <CardHeader>
                    <CardTitle className="line-clamp-1 group-hover:text-primary transition-colors">
                      {org.name}
                    </CardTitle>
                    <Badge tone={org.isActive ? 'success' : 'neutral'}>
                      {org.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </CardHeader>
                  <CardContent className="pt-3 space-y-3">
                    <p className="text-sm text-muted capitalize">
                      Plan: <span className="font-medium text-foreground">{org.plan}</span>
                    </p>
                    {org.domain && (
                      <p className="text-xs text-muted truncate">{org.domain}</p>
                    )}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-muted">
                        <span>Seat usage</span>
                        <span>{org.usedSeats} / {org.maxSeats}</span>
                      </div>
                      <Progress value={seatPct} label={`Seat usage: ${org.usedSeats} of ${org.maxSeats}`} />
                    </div>
                  </CardContent>
                </Card>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
