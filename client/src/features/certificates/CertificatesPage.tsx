import { useQuery } from '@tanstack/react-query'
import { Award } from 'lucide-react'
import { fetchMyCertificates } from '../assignments/api'
import { getErrorMessage } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'

export function CertificatesPage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['certificates'],
    queryFn: fetchMyCertificates,
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-56" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-44 rounded-2xl" />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />
  }

  const certs = data?.certificates ?? []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Certificates</h1>
        <p className="mt-1 text-sm text-muted">Your earned course completion certificates.</p>
      </div>

      {certs.length === 0 ? (
        <EmptyState
          icon={<Award className="size-7" />}
          title="No certificates yet"
          description="Complete courses to earn certificates you can share and verify."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {certs.map((cert) => (
            <Card key={cert._id} className="flex flex-col">
              <CardHeader className="flex flex-row items-start justify-between gap-2">
                <div className="flex size-10 items-center justify-center rounded-xl bg-tan/25 text-primary">
                  <Award className="size-5" aria-hidden="true" />
                </div>
                <Badge
                  tone={
                    cert.status === 'active'
                      ? 'success'
                      : cert.status === 'expired'
                        ? 'warning'
                        : 'danger'
                  }
                >
                  {cert.status}
                </Badge>
              </CardHeader>
              <CardContent className="mt-auto space-y-2">
                <CardTitle className="text-base">{cert.courseTitle}</CardTitle>
                <p className="text-xs text-muted">
                  Issued {new Date(cert.issuedAt).toLocaleDateString()}
                  {cert.expiresAt && ` · Expires ${new Date(cert.expiresAt).toLocaleDateString()}`}
                </p>
                <a
                  href={`/verify/${cert.verificationId}`}
                  className="text-xs text-primary underline underline-offset-2 hover:text-primary-dark"
                >
                  Verify Certificate
                </a>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
