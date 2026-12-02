import type { GuardianPermissions, Relationship } from './types'

export const PERMISSION_OPTIONS: { key: keyof GuardianPermissions; label: string }[] = [
  { key: 'viewCourses', label: 'Courses' },
  { key: 'viewProgress', label: 'Progress' },
  { key: 'viewCertificates', label: 'Certificates' },
  { key: 'viewAttendanceTime', label: 'Study time' },
]

export const RELATIONSHIP_OPTIONS: { value: Relationship; label: string }[] = [
  { value: 'parent', label: 'Parent' },
  { value: 'guardian', label: 'Guardian' },
  { value: 'sponsor', label: 'Sponsor' },
  { value: 'mentor', label: 'Mentor' },
]

/** The link a student shares with the guardian. */
export function buildInviteLink(token: string, origin: string): string {
  return `${origin.replace(/\/+$/, '')}/guardian/accept/${token}`
}

/** Link for a parent without an account: opens the email + code page with both fields filled in. */
export function buildAccessLink(token: string, email: string, origin: string): string {
  const params = new URLSearchParams({ email, code: token })
  return `${origin.replace(/\/+$/, '')}/guardian/access?${params.toString()}`
}

/** Accepts a full invite link or just the code, and returns the code ('' if it looks wrong). */
export function extractInviteToken(input: string): string {
  const cleaned = input.trim().split(/[?#]/)[0] ?? ''
  const last = cleaned.split('/').filter(Boolean).pop() ?? ''
  return /^[A-Za-z0-9_-]+$/.test(last) ? last : ''
}