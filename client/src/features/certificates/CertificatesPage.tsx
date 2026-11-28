import { useQuery } from '@tanstack/react-query'
import { Award, Copy, ExternalLink, Share2 } from 'lucide-react'
import { toast } from 'sonner'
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
              <CardContent className="mt-auto space-y-3">
                <CardTitle className="text-base">{cert.courseTitle}</CardTitle>
                <p className="text-xs text-muted">
                  Issued {new Date(cert.issuedAt).toLocaleDateString()}
                  {cert.expiresAt && ` · Expires ${new Date(cert.expiresAt).toLocaleDateString()}`}
                </p>

                <div className="flex flex-col gap-2 pt-2 border-t border-border">
                  <div className="flex items-center justify-between gap-2">
                    <a
                      href={`/verify/${cert.verificationId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline underline-offset-2 hover:opacity-80"
                    >
                      <ExternalLink className="size-3.5" /> Verify Certificate
                    </a>

                    <button
                      type="button"
                      onClick={() => {
                        const verifyUrl = `${window.location.origin}/verify/${cert.verificationId}`
                        void navigator.clipboard.writeText(verifyUrl)
                        toast.success('Certificate link copied!')
                      }}
                      title="Copy link"
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-xs font-medium text-muted hover:bg-surface-muted hover:text-foreground"
                    >
                      <Copy className="size-3" /> Copy
                    </button>
                  </div>

                  <a
                    href={`https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(cert.courseTitle)}&organizationName=SkillForge&issueYear=${new Date(cert.issuedAt).getFullYear()}&issueMonth=${new Date(cert.issuedAt).getMonth() + 1}&certUrl=${encodeURIComponent(`${window.location.origin}/verify/${cert.verificationId}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0077B5]/10 px-3 py-1.5 text-xs font-semibold text-[#0077B5] hover:bg-[#0077B5]/20 transition-colors"
                  >
                    <Share2 className="size-3.5" /> Add to LinkedIn Profile
                  </a>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
