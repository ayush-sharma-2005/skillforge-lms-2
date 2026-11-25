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