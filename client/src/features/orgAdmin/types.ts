export interface Organization {
  _id: string; name: string; domain?: string;
  plan: string; maxSeats: number; usedSeats: number;
  isActive: boolean; createdAt: string;
  courses: { _id: string; title: string }[];
}

export interface OrgMember {
  _id: string; name: string; email: string;
  role: string; joinedAt: string;
}

export interface OrgAnalytics {
  totalMembers: number; activeStudents: number;
  completionRate: number; seatUtilization: number;
  courseStats: { courseId: string; title: string; enrolledCount: number; completionRate: number }[];
}

export interface BulkEnrollResult {
  enrolled: number; skipped: number; errors: string[];
}

// Guardian types
export interface GuardianStudent {
  studentId: string; studentName: string; studentEmail: string;
  permissions: { viewProgress: boolean; viewCertificates: boolean; viewLearningTime: boolean };
}

export interface StudentProgressForGuardian {
  student: { id: string; name: string; email: string };
  courses: {
    courseId: string; title: string; thumbnail?: string;
    progress: { completedLessons: number; totalLessons: number; percentage: number };
    lastAccessedAt: string | null;
  }[];
  learningTime: { totalHours: number; past7DaysHours: number };
  certificates: { _id: string; courseTitle: string; issuedAt: string; expiresAt?: string }[];
}
