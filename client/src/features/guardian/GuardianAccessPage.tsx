import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertCircle, KeyRound, Mail } from 'lucide-react'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { useAuth } from '@/context/AuthContext'
import { ApiError, getErrorMessage } from '@/lib/api'
import { extractInviteToken } from './helpers'

/**
 * Public page for parents and guardians. They do not need a student or instructor account:
 * the email the student invited plus the invite code is enough to see the student's progress.
 */
export function GuardianAccessPage() {
  const { user, guardianAccess } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const [email, setEmail] = useState(params.get('email') ?? '')
  const [code, setCode] = useState(params.get('code') ?? '')
  const [error, setError] = useState<string | null>(null)
  const [existingAccount, setExistingAccount] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  if (user?.role === 'guardian') return <Navigate to="/guardian" replace />

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setExistingAccount(false)

    const cleanEmail = email.trim()
    // Accept a pasted full link as well as the bare code.
    const cleanCode = extractInviteToken(code)

    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter the email address the student invited.')
      return
    }
    if (!cleanCode) {
      setError('Enter the invite code you received.')
      return
    }

    setSubmitting(true)
    try {
      await guardianAccess({ email: cleanEmail, code: cleanCode })
      navigate('/guardian', { replace: true })
    } catch (err) {
      setExistingAccount(err instanceof ApiError && err.status === 409 && /already has a SkillForge account/i.test(err.message))
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Parent & guardian access"
      subtitle="See how your student is learning. No SkillForge account needed."
      footer={
        <>
          Already have a SkillForge account?{' '}
          <Link to="/login" className="font-bold text-foreground underline-offset-4 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {error && (
          <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <div className="space-y-2">
              <span>{error}</span>
              {existingAccount && (
                <p>
                  <Link
                    to="/login"
                    state={{ from: `/guardian/accept/${extractInviteToken(code)}` }}
                    className="font-semibold underline underline-offset-2"
                  >
                    Sign in and accept the invite
                  </Link>
                </p>
              )}
            </div>
          </div>
        )}

        <Field
          label="Your email"
          type="email"
          autoComplete="email"
          placeholder="parent@email.com"
          hint="The email the student typed when inviting you."
          icon={<Mail className="size-5" />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <Field
          label="Invite code"
          autoComplete="off"
          placeholder="Paste the code or the link"
          icon={<KeyRound className="size-5" />}
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />

        <Button type="submit" size="lg" fullWidth loading={submitting}>
          {submitting ? 'Checking…' : 'View my student’s progress'}
        </Button>
      </form>
    </AuthLayout>
  )
}
