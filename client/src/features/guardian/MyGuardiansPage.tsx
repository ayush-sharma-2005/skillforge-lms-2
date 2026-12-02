import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AlertCircle, Copy, Mail, RotateCcw, UserPlus, UserX } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Checkbox } from '@/components/ui/Checkbox'
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { Field } from '@/components/ui/Field'
import { Select } from '@/components/ui/Select'
import { applyServerError } from '@/features/auth/authForm'
import { getErrorMessage } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { fetchMyGuardians, inviteGuardian, revokeGuardian, updateGuardianPermissions } from './api'
import { buildAccessLink, PERMISSION_OPTIONS, RELATIONSHIP_OPTIONS } from './helpers'
import type { GuardianLink, GuardianPermissions, InviteInput, InviteResult, LinkStatus } from './types'

const schema = z.object({
  guardianEmail: z.string().trim().min(1, 'Enter their email').pipe(z.email('Enter a valid email address')),
  relationship: z.enum(['parent', 'guardian', 'sponsor', 'mentor']),
  viewCourses: z.boolean(),
  viewProgress: z.boolean(),
  viewCertificates: z.boolean(),
  viewAttendanceTime: z.boolean(),
})
type FormValues = z.infer<typeof schema>

const STATUS_LABEL: Record<LinkStatus, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Declined',
  revoked: 'Revoked',
}

const STATUS_TONE: Record<LinkStatus, 'success' | 'warning' | 'danger' | 'neutral'> = {
  pending: 'warning',
  accepted: 'success',
  rejected: 'neutral',
  revoked: 'danger',
}

async function copyText(text: string, what: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(`${what} copied`)
  } catch {
    toast.error('Could not copy. Select the text and copy it by hand.')
  }
}

function InviteLinkBox({ token, email }: { token: string; email: string }) {
  const link = buildAccessLink(token, email, window.location.origin)
  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Field label="Parent access link" readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
        </div>
        <Button type="button" variant="secondary" size="lg" onClick={() => void copyText(link, 'Access link')}>
          <Copy className="size-4" aria-hidden="true" /> Copy link
        </Button>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Field label="Invite code" readOnly value={token} onFocus={(e) => e.currentTarget.select()} />
        </div>
        <Button type="button" variant="secondary" size="lg" onClick={() => void copyText(token, 'Invite code')}>
          <Copy className="size-4" aria-hidden="true" /> Copy code
        </Button>
      </div>
    </div>
  )
}

interface LinkCardProps {
  link: GuardianLink
  busy: boolean
  onPermission: (link: GuardianLink, key: keyof GuardianPermissions, value: boolean) => void
  onRevoke: (link: GuardianLink) => void
  onReinvite: (link: GuardianLink) => void
}

function LinkCard({ link, busy, onPermission, onRevoke, onReinvite }: LinkCardProps) {
  const isOpen = link.status === 'pending' || link.status === 'accepted'
  const canReinvite = link.status === 'revoked' || link.status === 'rejected'

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-semibold text-foreground">{link.guardianUser?.name ?? link.guardianEmail}</p>
            {link.guardianUser && <p className="truncate text-sm text-muted">{link.guardianEmail}</p>}
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="brand">{link.relationship}</Badge>
            <Badge tone={STATUS_TONE[link.status]}>{STATUS_LABEL[link.status]}</Badge>
          </div>
        </div>

        <p className="text-sm text-muted">
          Invited {formatDate(link.invitedAt)}
          {link.status === 'accepted' && link.acceptedAt ? `, accepted ${formatDate(link.acceptedAt)}` : ''}
          {link.status === 'revoked' && link.revokedAt ? `, revoked ${formatDate(link.revokedAt)}` : ''}
        </p>

        {link.status === 'pending' && <InviteLinkBox token={link.inviteToken} email={link.guardianEmail} />}

        {isOpen && (
          <fieldset disabled={busy}>
            <legend className="mb-2 text-sm font-semibold text-foreground">
              What they can see<span className="sr-only"> ({link.guardianEmail})</span>
            </legend>
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              {PERMISSION_OPTIONS.map(({ key, label }) => (
                <Checkbox
                  key={key}
                  label={label}
                  checked={link.permissions[key]}
                  onChange={(e) => onPermission(link, key, e.target.checked)}
                />
              ))}
            </div>
          </fieldset>
        )}

        <div className="flex flex-wrap gap-2">
          {isOpen && (
            <Button
              size="sm"
              variant="secondary"
              disabled={busy}
              aria-label={`Revoke access for ${link.guardianEmail}`}
              onClick={() => onRevoke(link)}
            >
              <UserX className="size-4" aria-hidden="true" /> {link.status === 'pending' ? 'Cancel invite' : 'Revoke access'}
            </Button>
          )}
          {canReinvite && (
            <Button
              size="sm"
              disabled={busy}
              aria-label={`Invite ${link.guardianEmail} again`}
              onClick={() => onReinvite(link)}
            >
              <RotateCcw className="size-4" aria-hidden="true" /> Invite again
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export function MyGuardiansPage() {
  const queryClient = useQueryClient()
  const [banner, setBanner] = useState<string | null>(null)
  const [lastInvite, setLastInvite] = useState<InviteResult | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      guardianEmail: '',
      relationship: 'parent',
      viewCourses: true,
      viewProgress: true,
      viewCertificates: true,
      viewAttendanceTime: true,
    },
  })

  const linksQuery = useQuery({ queryKey: ['guardian', 'links'], queryFn: () => fetchMyGuardians() })
  const refreshLinks = () => void queryClient.invalidateQueries({ queryKey: ['guardian', 'links'] })

  const invite = useMutation({
    mutationFn: (input: InviteInput) => inviteGuardian(input),
    onSuccess: (data) => {
      setLastInvite(data)
      toast.success(`Invite created for ${data.guardianEmail}`)
      refreshLinks()
    },
  })

  const changePermission = useMutation({
    mutationFn: (input: { linkId: string; key: keyof GuardianPermissions; value: boolean }) => {
      const permissions: Partial<GuardianPermissions> = {}
      permissions[input.key] = input.value
      return updateGuardianPermissions(input.linkId, permissions)
    },
    onSuccess: () => {
      toast.success('Permissions updated')
      refreshLinks()
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })

  const revoke = useMutation({
    mutationFn: (linkId: string) => revokeGuardian(linkId),
    onSuccess: () => {
      toast.success('Access removed')
      refreshLinks()
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })

  const onSubmit = handleSubmit(async (values) => {
    setBanner(null)
    try {
      await invite.mutateAsync({
        guardianEmail: values.guardianEmail,
        relationship: values.relationship,
        permissions: {
          viewCourses: values.viewCourses,
          viewProgress: values.viewProgress,
          viewCertificates: values.viewCertificates,
          viewAttendanceTime: values.viewAttendanceTime,
        },
      })
      reset({ ...values, guardianEmail: '' })
    } catch (error) {
      setBanner(applyServerError(error, setError, ['guardianEmail', 'relationship']))
    }
  })

  const onRevoke = (link: GuardianLink) => {
    const question =
      link.status === 'pending'
        ? `Cancel the invite for ${link.guardianEmail}?`
        : `Stop ${link.guardianEmail} from seeing your progress?`
    if (window.confirm(question)) revoke.mutate(link._id)
  }

  const onReinvite = async (link: GuardianLink) => {
    try {
      await invite.mutateAsync({
        guardianEmail: link.guardianEmail,
        relationship: link.relationship,
        permissions: link.permissions,
      })
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  const busy = invite.isPending || changePermission.isPending || revoke.isPending

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">My guardians</h1>
        <p className="mt-1 max-w-2xl text-muted">
          Invite a parent, guardian or mentor to follow your learning. You choose what they can see, and you can stop their access at any time.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Invite someone</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} noValidate className="space-y-5">
            {banner && (
              <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{banner}</span>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Guardian email"
                type="email"
                autoComplete="off"
                placeholder="parent@email.com"
                icon={<Mail className="size-5" />}
                error={errors.guardianEmail?.message}
                {...register('guardianEmail')}
              />
              <Select label="Relationship" {...register('relationship')}>
                {RELATIONSHIP_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </div>

            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-foreground">What can they see?</legend>
              <div className="flex flex-wrap gap-x-6 gap-y-3">
                {PERMISSION_OPTIONS.map(({ key, label }) => (
                  <Checkbox key={key} label={label} {...register(key)} />
                ))}
              </div>
            </fieldset>

            <Button type="submit" loading={isSubmitting}>
              Create invite
            </Button>
          </form>
        </CardContent>
      </Card>

      {lastInvite && (
        <Card>
          <CardContent className="space-y-3">
            <p role="status" className="font-semibold text-foreground">
              Invite ready for {lastInvite.guardianEmail}
            </p>
            <p className="text-sm text-muted">
              We do not send emails yet. Send them the link (or the invite code) yourself on WhatsApp, SMS or email. They do not need a SkillForge account: they open the link with this email and see only what you allow.
            </p>
            <InviteLinkBox token={lastInvite.inviteToken} email={lastInvite.guardianEmail} />
          </CardContent>
        </Card>
      )}

      <section aria-labelledby="links-heading" className="space-y-4">
        <h2 id="links-heading" className="text-lg font-semibold text-foreground">
          People with access
        </h2>

        {linksQuery.isPending && <Skeleton className="h-40 rounded-2xl" />}
        {linksQuery.isError && <ErrorState message={getErrorMessage(linksQuery.error)} onRetry={() => void linksQuery.refetch()} />}

        {linksQuery.data && linksQuery.data.length === 0 && (
          <EmptyState
            icon={<UserPlus className="size-7" />}
            title="No guardians yet"
            description="Invite a parent or mentor above. They will see only what you allow."
          />
        )}

        {linksQuery.data?.map((link) => (
          <LinkCard
            key={link._id}
            link={link}
            busy={busy}
            onPermission={(l, key, value) => changePermission.mutate({ linkId: l._id, key, value })}
            onRevoke={onRevoke}
            onReinvite={(l) => void onReinvite(l)}
          />
        ))}
      </section>
    </div>
  )
}