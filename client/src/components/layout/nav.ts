import {
  Award,
  BarChart3,
  BookOpen,
  Building2,
  ClipboardCheck,
  Compass,
  Eye,
  FolderOpen,
  Heart,
  LayoutDashboard,
  Library,
  Map,
  MessageSquareWarning,
  Route,
  ShieldCheck,
  User,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { UserRole } from '@/types'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  soon?: boolean
}

const student: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'My Courses', to: '/my-courses', icon: BookOpen },
  { label: 'Wishlist', to: '/wishlist', icon: Heart },
  { label: 'Course Catalog', to: '/courses', icon: Compass },
  { label: 'Learning Paths', to: '/learning-paths', icon: Route },
  { label: 'My Paths', to: '/my-paths', icon: Map },
  { label: 'Peer Reviews', to: '/peer-reviews', icon: ClipboardCheck },
  { label: 'Certificates', to: '/certificates', icon: Award },
  { label: 'My Guardians', to: '/guardians', icon: UserPlus },
  { label: 'Guardian View', to: '/guardian', icon: Eye },
  { label: 'Profile & Settings', to: '/profile', icon: User },
]

const instructor: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'My Courses', to: '/instructor/courses', icon: Library },
  { label: 'Assignments & Grading', to: '/instructor/assignments', icon: ClipboardCheck },
  { label: 'Peer Review Setup', to: '/instructor/peer-reviews', icon: Users },
  { label: 'Content Tools', to: '/instructor/content', icon: FolderOpen },
  { label: 'Moderation', to: '/instructor/moderation', icon: MessageSquareWarning },
  { label: 'Manage Paths', to: '/instructor/learning-paths', icon: Route },
  { label: 'Course Catalog', to: '/courses', icon: Compass },
  { label: 'Profile & Settings', to: '/profile', icon: User },
]

const orgAdmin: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Organizations', to: '/org-admin', icon: Building2 },
  { label: 'Course Catalog', to: '/courses', icon: Compass },
  { label: 'Profile & Settings', to: '/profile', icon: User },
]

const admin: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Admin Overview', to: '/admin', icon: ShieldCheck },
  { label: 'Manage Users', to: '/admin/users', icon: Users },
  { label: 'Manage Courses', to: '/admin/courses', icon: Library },
  { label: 'Instructor Hub', to: '/instructor/dashboard', icon: BarChart3 },
  { label: 'Organizations', to: '/org-admin', icon: Building2 },
  { label: 'Course Catalog', to: '/courses', icon: Compass },
  { label: 'Profile & Settings', to: '/profile', icon: User },
]

// Parents/guardians signed in with an invite code only ever see their students.
const guardian: NavItem[] = [{ label: 'My students', to: '/guardian', icon: Eye }]

export const navByRole: Record<UserRole, NavItem[]> = {
  student,
  instructor,
  org_admin: orgAdmin,
  admin,
  guardian,
}