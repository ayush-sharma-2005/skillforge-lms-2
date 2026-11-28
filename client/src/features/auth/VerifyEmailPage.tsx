import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { CheckCircle2, AlertCircle, Mail, ArrowRight, Loader2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { useAuth } from '@/context/AuthContext'
import { api, getErrorMessage } from '@/lib/api'

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const tokenFromUrl = searchParams.get('token') ?? ''
  const navigate = useNavigate()
  const { user, refreshUser } = useAuth()

  const [tokenInput, setTokenInput] = useState('')
  const [resendEmail, setResendEmail] = useState(user?.email ?? '')

  // 1. Auto-verify query when token is present in the URL
  const verifyQuery = useQuery({
    queryKey: ['verify-email', tokenFromUrl],
    queryFn: async () => {
      const res = await api.post<{ message: string }>('/auth/verify-email', { token: tokenFromUrl })
      await refreshUser()
      toast.success('Your email has been verified!')
      return res
    },
    enabled: Boolean(tokenFromUrl),
    retry: false,
  })

  // 2. Manual verification mutation if user enters token by hand
  const manualVerifyMutation = useMutation({
    mutationFn: async (tokenToUse: string) => {
      const res = await api.post<{ message: string }>('/auth/verify-email', { token: tokenToUse.trim() })
      await refreshUser()
      return res
    },
    onSuccess: () => {
      toast.success('Your email has been verified!')
    },
  })

  // 3. Resend verification mutation
  const resendMutation = useMutation({
    mutationFn: async (email?: string) => {
      return api.post<{ message: string }>('/auth/resend-verification', {
        email: email?.trim() || undefined,
      })
    },
    onSuccess: () => {
      toast.success('A new verification email has been sent. Check your inbox!')
    },
    onError: (err) => {
      toast.error(getErrorMessage(err))
    },
  })

  const isLoading = verifyQuery.isLoading || manualVerifyMutation.isPending
  const isSuccess = verifyQuery.isSuccess || manualVerifyMutation.isSuccess
  const isError = verifyQuery.isError || manualVerifyMutation.isError
  const errorObj = verifyQuery.error || manualVerifyMutation.error
  const errorMessage = errorObj ? getErrorMessage(errorObj) : null

  return (
    <AuthLayout
      title="Email Verification"
      subtitle="Confirm your email to unlock all platform features"
      footer={
        <Link to="/dashboard" className="font-bold text-foreground underline-offset-4 hover:underline">
          Back to Dashboard
        </Link>
      }
    >
      <div className="space-y-6">
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-8 text-center space-y-4">
            <Loader2 className="size-12 animate-spin text-primary" />
            <h3 className="text-lg font-bold text-foreground">Verifying your email...</h3>
            <p className="text-sm text-muted">
              Please wait while we confirm your verification link with the server.
            </p>
          </div>
        )}

        {isSuccess && (
          <div className="flex flex-col items-center justify-center py-6 text-center space-y-4">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-success/15 text-success">
              <CheckCircle2 className="size-10" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-bold text-foreground">Email Verified!</h3>
              <p className="text-sm text-muted">
                Your email address has been successfully verified. You now have full access to SkillForge courses, certificates, and discussions.
              </p>
            </div>
            <Button
              size="lg"
              fullWidth
              onClick={() => navigate(user ? '/dashboard' : '/login')}
            >
              {user ? 'Continue to Dashboard' : 'Sign In to Your Account'}
              <ArrowRight className="size-4" />
            </Button>
          </div>
        )}

        {isError && (
          <div className="space-y-5">
            <div className="flex items-start gap-3 rounded-2xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
              <AlertCircle className="mt-0.5 size-5 shrink-0" />
              <div>
                <p className="font-semibold">Verification Failed</p>
                <p className="mt-0.5 text-xs text-danger/90">
                  {errorMessage || 'The verification link is invalid or has expired.'}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-surface-muted/50 p-5 space-y-4">
              <h4 className="text-sm font-bold text-foreground">Request a New Verification Link</h4>
              <p className="text-xs text-muted">
                Enter your email address below and we will send you a fresh verification link.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  resendMutation.mutate(resendEmail)
                }}
                className="space-y-3"
              >
                <Field
                  label="Email address"
                  type="email"
                  placeholder="your@email.com"
                  icon={<Mail className="size-4" />}
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  required
                />
                <Button type="submit" size="md" fullWidth loading={resendMutation.isPending}>
                  <RefreshCw className="size-4" /> Resend Verification Email
                </Button>
              </form>
            </div>
          </div>
        )}

        {!isLoading && !isSuccess && !isError && (
          <div className="space-y-5">
            <div className="flex flex-col items-center text-center space-y-2 py-2">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Mail className="size-7" />
              </div>
              <h3 className="text-lg font-bold text-foreground">Check Your Inbox</h3>
              <p className="text-xs text-muted max-w-sm">
                We sent a verification link to your email address when you registered. Click the link in that email to verify your account.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface-muted/40 p-4 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted">
                Or Enter Verification Token Manually
              </h4>
              <Field
                label="Verification Token"
                placeholder="Paste the 64-character token here"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
              />
              <Button
                type="button"
                size="md"
                fullWidth
                disabled={!tokenInput.trim() || manualVerifyMutation.isPending}
                loading={manualVerifyMutation.isPending}
                onClick={() => manualVerifyMutation.mutate(tokenInput)}
              >
                Verify Token
              </Button>
            </div>

            <div className="pt-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  resendMutation.mutate(resendEmail)
                }}
                className="space-y-3"
              >
                <Field
                  label="Didn't receive the email?"
                  type="email"
                  placeholder="your@email.com"
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                />
                <Button
                  type="submit"
                  variant="secondary"
                  size="md"
                  fullWidth
                  loading={resendMutation.isPending}
                >
                  <RefreshCw className="size-4" /> Resend Verification Email
                </Button>
              </form>
            </div>
          </div>
        )}
      </div>
    </AuthLayout>
  )
}
