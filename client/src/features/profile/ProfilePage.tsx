import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  User,
  Shield,
  Key,
  CheckCircle2,
  AlertCircle,
  Mail,
  Calendar,
  Lock,
  Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Feedback'
import { Field } from '@/components/ui/Field'
import { Tabs } from '@/components/ui/Tabs'
import { useAuth } from '@/context/AuthContext'
import { api, getErrorMessage } from '@/lib/api'
import { formatDate, initials, roleLabels } from '@/lib/format'

export function ProfilePage() {
  const { user, refreshUser } = useAuth()

  // Profile Edit State
  const [name, setName] = useState(user?.name ?? '')
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false)

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)

  if (!user) return null

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || name.trim().length < 2) {
      toast.error('Name must be at least 2 characters')
      return
    }

    setIsUpdatingProfile(true)
    try {
      await api.patch('/users/profile', { name: name.trim() })
      await refreshUser()
      toast.success('Profile updated successfully!')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setIsUpdatingProfile(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordError(null)

    if (!currentPassword) {
      setPasswordError('Please enter your current password')
      return
    }

    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters')
      return
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match')
      return
    }

    setIsChangingPassword(true)
    try {
      await api.patch('/users/change-password', {
        currentPassword,
        newPassword,
      })
      toast.success('Password changed successfully!')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      const msg = getErrorMessage(err)
      setPasswordError(msg)
      toast.error(msg)
    } finally {
      setIsChangingPassword(false)
    }
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header Profile Hero Card */}
      <Card className="p-6 bg-gradient-to-br from-surface to-surface-muted/60 shadow-soft">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-brand-gradient text-2xl font-bold text-on-primary shadow-soft">
              {initials(user.name)}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-foreground">{user.name}</h1>
                <Badge tone="brand">{roleLabels[user.role] ?? user.role}</Badge>
              </div>
              <p className="text-sm text-muted flex items-center gap-1.5">
                <Mail className="size-3.5 text-muted" />
                {user.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-col items-start sm:items-end gap-2 text-xs text-muted">
            <div className="flex items-center gap-1.5">
              <Calendar className="size-3.5" />
              <span>Joined {user.createdAt ? formatDate(user.createdAt) : 'Recently'}</span>
            </div>
            <div>
              {user.isEmailVerified ? (
                <span className="inline-flex items-center gap-1 font-semibold text-success">
                  <CheckCircle2 className="size-3.5" /> Email Verified
                </span>
              ) : (
                <Link
                  to="/verify-email"
                  className="inline-flex items-center gap-1 font-semibold text-warning underline hover:opacity-85"
                >
                  <AlertCircle className="size-3.5" /> Unverified (Verify Now)
                </Link>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Settings Tabs */}
      <Tabs
        label="Account Settings"
        items={[
          {
            id: 'general',
            label: 'Profile Details',
            content: (
              <div className="pt-4 space-y-6">
                <Card className="p-6">
                  <CardHeader className="p-0 pb-4">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <User className="size-5 text-primary" /> Personal Information
                    </CardTitle>
                    <p className="text-xs text-muted">
                      Update your account name and review your email and assigned platform privileges.
                    </p>
                  </CardHeader>
                  <CardContent className="p-0 space-y-5">
                    <form onSubmit={handleUpdateProfile} className="space-y-4">
                      <Field
                        label="Full Name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your full name"
                        required
                      />

                      <div className="space-y-1">
                        <label className="block text-sm font-medium text-foreground">Email Address</label>
                        <input
                          type="email"
                          value={user.email}
                          disabled
                          className="w-full rounded-xl border border-border bg-surface-muted/70 px-3.5 py-2.5 text-sm text-muted cursor-not-allowed"
                        />
                        <p className="text-[0.7rem] text-muted">
                          Email address is tied to your login identity and cannot be changed directly.
                        </p>
                      </div>

                      <div className="pt-2 flex justify-end">
                        <Button type="submit" loading={isUpdatingProfile} disabled={name === user.name}>
                          Save Changes
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              </div>
            ),
          },
          {
            id: 'security',
            label: 'Security & Password',
            content: (
              <div className="pt-4 space-y-6">
                <Card className="p-6">
                  <CardHeader className="p-0 pb-4">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Key className="size-5 text-primary" /> Change Password
                    </CardTitle>
                    <p className="text-xs text-muted">
                      Ensure your account remains safe with a strong password (minimum 8 characters).
                    </p>
                  </CardHeader>
                  <CardContent className="p-0">
                    <form onSubmit={handleChangePassword} className="space-y-4">
                      {passwordError && (
                        <div className="flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                          <AlertCircle className="size-4 shrink-0" />
                          <span>{passwordError}</span>
                        </div>
                      )}

                      <Field
                        label="Current Password"
                        type="password"
                        revealable
                        placeholder="Enter current password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        required
                      />

                      <Field
                        label="New Password"
                        type="password"
                        revealable
                        placeholder="At least 8 characters"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                      />

                      <Field
                        label="Confirm New Password"
                        type="password"
                        revealable
                        placeholder="Re-enter new password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                      />

                      <div className="pt-2 flex justify-end">
                        <Button type="submit" loading={isChangingPassword}>
                          <Lock className="size-4" /> Update Password
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>

                <Card className="p-5 border-border bg-surface-muted/40">
                  <div className="flex items-center gap-3">
                    <Shield className="size-6 text-primary shrink-0" />
                    <div>
                      <h4 className="text-sm font-semibold text-foreground">Session Security</h4>
                      <p className="text-xs text-muted">
                        Your session is secured using HTTP-only cookies protected against cross-site scripting (XSS).
                      </p>
                    </div>
                  </div>
                </Card>
              </div>
            ),
          },
          {
            id: 'preferences',
            label: 'Learning Perks',
            content: (
              <div className="pt-4 space-y-4">
                <Card className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Sparkles className="size-5" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-foreground">Verified Credential Guarantee</h4>
                      <p className="text-xs text-muted leading-relaxed">
                        Every course completed on SkillForge automatically awards a cryptographically verifiable completion certificate that can be shared on LinkedIn, added to resumes, and verified by recruiters.
                      </p>
                    </div>
                  </div>
                </Card>
              </div>
            ),
          },
        ]}
      />
    </div>
  )
}
