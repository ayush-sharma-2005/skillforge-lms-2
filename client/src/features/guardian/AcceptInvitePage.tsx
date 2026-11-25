import { Link, useParams } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { buttonClasses } from '@/components/ui/buttonStyles'
import { Card, CardContent } from '@/components/ui/Card'
import { getErrorMessage } from '@/lib/api'
import { acceptInvite } from './api'
import type { AcceptResult } from './types'

function studentInfo(result: AcceptResult): { id: string; name: string | null } {
  if (typeof result.student === 'string') return { id: result.student, name: null }
  return { id: result.student._id, name: result.student.name }
}

export function AcceptInvitePage() {
  const { inviteToken = '' } = useParams<{ inviteToken: string }>()
  const queryClient = useQueryClient()

  const accept = useMutation({
    mutationFn: () => acceptInvite(inviteToken),
    onSuccess: () => {
      toast.success('Invitation accepted')
      void queryClient.invalidateQueries({ queryKey: ['guardian', 'students'] })
    },
  })

  const result = accept.data

  if (result) {
    const info = studentInfo(result)
    return (
      <div className="mx-auto max-w-xl">
        <Card>
          <CardContent className="space-y-4 text-center">
            <CheckCircle2 className="mx-auto size-12 text-success" aria-hidden="true" />
            <h1 role="status" className="text-2xl font-bold tracking-tight text-foreground">
              Invitation accepted
            </h1>
            <p className="text-muted">
              {info.name ? `You can now follow ${info.name}'s learning` : 'You can now follow their learning'}, within what they chose to share.
            </p>
            <Link to={`/guardian/students/${info.id}`} className={buttonClasses({ size: 'lg' })}>
              Open progress
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-xl">
      <Card>
        <CardContent className="space-y-5 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-tan/25 text-primary" aria-hidden="true">
            <ShieldCheck className="size-7" />
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Guardian invitation</h1>
          <p className="text-muted">
            A student invited you to follow their learning progress. You will only see what they chose to share, and they can remove your access at any time.
          </p>

          {accept.isError && (
            <div role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
              {getErrorMessage(accept.error)}
            </div>
          )}

          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <Button size="lg" loading={accept.isPending} disabled={!inviteToken} onClick={() => accept.mutate()}>
              Accept invitation
            </Button>
            <Link to="/dashboard" className={buttonClasses({ variant: 'secondary', size: 'lg' })}>
              Not now
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}