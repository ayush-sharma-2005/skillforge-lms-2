import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { CheckCircle, XCircle, Award } from 'lucide-react'
import { verifyCertificate } from '../assignments/api'
import { getErrorMessage } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'

export function VerifyCertificatePage() {
  const { verificationId = '' } = useParams<{ verificationId: string }>()

  const { data, isLoading, error } = useQuery({
    queryKey: ['verify-certificate', verificationId],
    queryFn: () => verifyCertificate(verificationId),
    enabled: Boolean(verificationId),
    retry: false,
  })

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-md space-y-4">
          <Skeleton className="h-16 w-16 rounded-full mx-auto" />
          <Skeleton className="h-8 w-48 mx-auto" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-md">
          <ErrorState message={getErrorMessage(error)} />
        </div>
      </div>
    )
  }

  const cert = data?.certificate
  const isValid = data?.isValid ?? false

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-md space-y-6 text-center">
        <div className="flex justify-center">
          {isValid ? (
            <CheckCircle className="size-20 text-success" aria-hidden="true" />
          ) : (
            <XCircle className="size-20 text-danger" aria-hidden="true" />
          )}
        </div>

        <div>
          <h1 className="text-2xl font-bold text-foreground">
            {isValid ? 'Certificate Verified' : 'Certificate Not Found'}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {isValid
              ? 'This certificate is authentic and has been issued by SkillForge LMS.'
              : 'No valid certificate found for this verification ID.'}
          </p>
        </div>

        {isValid && cert && (
          <Card>
            <CardHeader className="items-center">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-tan/25 text-primary">
                <Award className="size-7" aria-hidden="true" />
              </div>
              <CardTitle className="text-lg">{cert.courseTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted">Recipient</dt>
                  <dd className="font-medium text-foreground">{cert.studentName}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Issued</dt>
                  <dd className="font-medium text-foreground">
                    {new Date(cert.issuedAt).toLocaleDateString()}
                  </dd>
                </div>
                {cert.expiresAt && (
                  <div className="flex justify-between">
                    <dt className="text-muted">Expires</dt>
                    <dd className="font-medium text-foreground">
                      {new Date(cert.expiresAt).toLocaleDateString()}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-muted">Status</dt>
                  <dd className="font-medium capitalize text-foreground">{cert.status}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        )}

        <p className="text-xs text-muted">
          Verification ID: <span className="font-mono">{verificationId}</span>
        </p>
      </div>
    </div>
  )
}
