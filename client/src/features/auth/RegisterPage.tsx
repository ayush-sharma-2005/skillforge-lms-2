import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AlertCircle, Mail, User } from 'lucide-react'
import { toast } from 'sonner'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { useAuth } from '@/context/AuthContext'
import { applyServerError } from './authForm'

import { getErrorMessage } from '@/lib/api'

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.5 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.8V6.5H1.4a12 12 0 0 0 0 11l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.5l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z" />
    </svg>
  )
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true" fill="currentColor">
      <path d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.2.8-.6v-2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.4 1 .1-.8.4-1.3.8-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.3 1.2a11.4 11.4 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.7 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.3c0 .4.2.7.8.6A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  )
}

// Same limits as server/src/modules/auth/auth.validation.ts
const schema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80, 'Name is too long'),
    email: z.string().trim().min(1, 'Enter your email').pipe(z.email('Enter a valid email address')),
    password: z.string().min(8, 'Use at least 8 characters').max(72, 'Use 72 characters or fewer'),
    confirm: z.string().min(1, 'Confirm your password'),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords do not match' })
type FormValues = z.infer<typeof schema>

export function RegisterPage() {
  const { user, register: registerUser, oauthLogin } = useAuth()
  const navigate = useNavigate()
  const [banner, setBanner] = useState<string | null>(null)
  const [selectedRole, setSelectedRole] = useState<'student' | 'instructor'>('student')
  const [isOAuthLoading, setIsOAuthLoading] = useState(false)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '', confirm: '' },
  })

  if (user) return <Navigate to="/dashboard" replace />

  const onSubmit = handleSubmit(async ({ name, email, password }) => {
    setBanner(null)
    try {
      await registerUser({ name, email, password, role: selectedRole })
      toast.success(
        selectedRole === 'instructor'
          ? 'Instructor account created. Welcome to SkillForge!'
          : 'Account created. Welcome to SkillForge!',
      )
      navigate('/dashboard', { replace: true })
    } catch (error) {
      setBanner(applyServerError(error, setError, ['name', 'email', 'password']))
    }
  })

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start your SkillForge learning journey"
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-foreground underline-offset-4 hover:underline">
            Sign In
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {banner && (
          <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{banner}</span>
          </div>
        )}

        {/* Role toggle */}
        <div>
          <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-2">
            I want to
          </label>
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-surface-muted p-1 border border-border">
            <button
              type="button"
              onClick={() => setSelectedRole('student')}
              className={`rounded-lg py-2 text-sm font-semibold transition-all ${
                selectedRole === 'student'
                  ? 'bg-surface text-foreground shadow-soft'
                  : 'text-muted hover:text-foreground'
              }`}
            >
              🎓 Learn (Student)
            </button>
            <button
              type="button"
              onClick={() => setSelectedRole('instructor')}
              className={`rounded-lg py-2 text-sm font-semibold transition-all ${
                selectedRole === 'instructor'
                  ? 'bg-surface text-foreground shadow-soft'
                  : 'text-muted hover:text-foreground'
              }`}
            >
              👨‍🏫 Teach (Instructor)
            </button>
          </div>
        </div>

        <Field label="Full name" autoComplete="name" placeholder="Your name" icon={<User className="size-5" />} error={errors.name?.message} {...register('name')} />
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="your@email.com"
          icon={<Mail className="size-5" />}
          error={errors.email?.message}
          {...register('email')}
        />
        <Field
          label="Password"
          type="password"
          revealable
          autoComplete="new-password"
          placeholder="At least 8 characters"
          error={errors.password?.message}
          {...register('password')}
        />
        <Field
          label="Confirm password"
          type="password"
          revealable
          autoComplete="new-password"
          placeholder="Repeat your password"
          error={errors.confirm?.message}
          {...register('confirm')}
        />

        <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
          {isSubmitting ? 'Creating account…' : 'Create Account'}
        </Button>
      </form>

      <div className="my-6 flex items-center gap-4 text-sm text-muted" role="separator" aria-label="or sign up with">
        <span className="h-px flex-1 bg-border" />
        or sign up with
        <span className="h-px flex-1 bg-border" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Button
          type="button"
          variant="secondary"
          size="lg"
          loading={isOAuthLoading}
          onClick={async () => {
            setIsOAuthLoading(true)
            try {
              const email = selectedRole === 'instructor' ? 'instructor.google@skillforge.com' : 'student.google@skillforge.com'
              const name = selectedRole === 'instructor' ? 'Dr. Google (Instructor)' : 'Alex Google (Student)'
              await oauthLogin({ provider: 'google', email, name, role: selectedRole })
              toast.success('Signed up with Google!')
              navigate('/dashboard', { replace: true })
            } catch (err) {
              toast.error(getErrorMessage(err))
            } finally {
              setIsOAuthLoading(false)
            }
          }}
        >
          <GoogleIcon /> Google
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="lg"
          loading={isOAuthLoading}
          onClick={async () => {
            setIsOAuthLoading(true)
            try {
              const email = selectedRole === 'instructor' ? 'instructor.github@skillforge.com' : 'developer.github@skillforge.com'
              const name = selectedRole === 'instructor' ? 'Lead GitHub (Instructor)' : 'Alex GitHub (Developer)'
              await oauthLogin({ provider: 'github', email, name, role: selectedRole })
              toast.success('Signed up with GitHub!')
              navigate('/dashboard', { replace: true })
            } catch (err) {
              toast.error(getErrorMessage(err))
            } finally {
              setIsOAuthLoading(false)
            }
          }}
        >
          <GitHubIcon /> GitHub
        </Button>
      </div>
    </AuthLayout>
  )
}
