export type Relationship = 'parent' | 'guardian' | 'sponsor' | 'mentor'
export type LinkStatus = 'pending' | 'accepted' | 'rejected' | 'revoked'

export interface GuardianPermissions {
  viewCourses: boolean
  viewProgress: boolean
  viewCertificates: boolean
  viewAttendanceTime: boolean
}

export interface PersonRef {
  _id: string
  name: string
  email?: string
}

/** One item from GET /api/guardians/my-guardians (student view). */
export interface GuardianLink {
  _id: string
  guardianEmail: string
  guardianUser?: PersonRef | null
  relationship: Relationship
  inviteToken: string
  status: LinkStatus
  permissions: GuardianPermissions
  invitedAt?: string
  acceptedAt?: string
  revokedAt?: string
}

export interface InviteInput {
  guardianEmail: string
  relationship: Relationship
  permissions: GuardianPermissions
}

/** POST /api/guardians/invite */
export interface InviteResult {
  id: string
  guardianEmail: string
  relationship: Relationship
  status: LinkStatus
  inviteToken: string
  permissions: GuardianPermissions
}

/** POST /api/guardians/accept/:token (student is populated, or a plain id if already accepted). */
export interface AcceptResult {
  _id: string
  status: LinkStatus
  relationship: Relationship
  student: string | PersonRef
}

/** One item from GET /api/guardians/students (guardian view). */
export interface LinkedStudent {
  linkId: string
  relationship: Relationship
  student: PersonRef | null
  permissions: GuardianPermissions
  acceptedAt?: string
}

export interface ChildCourse {
  courseId: string
  title: string
  category?: string
  level?: string
  thumbnail?: string
  enrolledAt?: string
  /** Only sent when the student allowed "progress". */
  progress?: {
    completedLessons: number
    totalLessons: number
    percentage: number
    lastAccessedAt?: string | null
  }
}

export interface ChildCertificate {
  _id: string
  verificationId: string
  issuedAt: string
  expiresAt?: string
  status: string
  metadata?: { courseTitle?: string }
}

/** GET /api/guardians/students/:studentId/progress. Sections are missing when not permitted. */
export interface ChildProgress {
  student: { id: string; name: string }
  relationship: Relationship
  permissions: GuardianPermissions
  courses?: ChildCourse[]
  certificates?: ChildCertificate[]
  attendanceTime?: { totalHours: number; totalSessions: number }
}