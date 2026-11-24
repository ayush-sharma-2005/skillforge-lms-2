import { useState, useRef, type ChangeEvent } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { ArrowLeft, Users, GraduationCap, TrendingUp, Percent, Trash2, Upload } from 'lucide-react'
import { fetchOrganization, fetchOrgMembers, fetchOrgAnalytics, bulkEnroll } from './api'
import { getErrorMessage, api } from '@/lib/api'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge, EmptyState, ErrorState, Progress, Skeleton } from '@/components/ui/Feedback'
import { Button } from '@/components/ui/Button'
import { Tabs } from '@/components/ui/Tabs'
import { formatRelative } from '@/lib/format'

// ── Stat card ────────────────────────────────────────────────────────────────

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode
  label: string
  value: string | number
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-tan/25 text-primary">
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-xs text-muted">{label}</p>
          <p className="text-xl font-bold text-foreground">{value}</p>
        </div>
      </CardContent>
    </Card>
  )
}

// ── Overview tab ─────────────────────────────────────────────────────────────

function OverviewTab({ orgId }: { orgId: string }) {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['org-analytics', orgId],
    queryFn: () => fetchOrgAnalytics(orgId),
  })

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}><CardContent><Skeleton className="h-16 w-full" /></CardContent></Card>
        ))}
      </div>
    )
  }

  if (isError) {
    return <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />
  }

  if (!data) return null

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard icon={<Users className="size-5" />} label="Total Members" value={data.totalMembers} />
      <StatCard icon={<GraduationCap className="size-5" />} label="Active Students" value={data.activeStudents} />
      <StatCard icon={<TrendingUp className="size-5" />} label="Completion Rate" value={`${data.completionRate}%`} />
      <StatCard icon={<Percent className="size-5" />} label="Seat Utilization" value={`${data.seatUtilization}%`} />
    </div>
  )
}

// ── Members tab ───────────────────────────────────────────────────────────────

function MembersTab({ orgId }: { orgId: string }) {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['org-members', orgId],
    queryFn: () => fetchOrgMembers(orgId),
  })
  const [removingId, setRemovingId] = useState<string | null>(null)

  const handleRemove = async (memberId: string) => {
    setRemovingId(memberId)
    try {
      await api.del(`/organizations/${orgId}/members/${memberId}`)
      void refetch()
    } catch {
      // silent – UI-only demo
    } finally {
      setRemovingId(null)
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    )
  }

  if (isError) {
    return <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />
  }

  const members = data?.members ?? []

  if (members.length === 0) {
    return (
      <EmptyState
        icon={<Users className="size-7" />}
        title="No members yet"
        description="This organization has no members."
      />
    )
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-sm">
        <thead className="bg-surface-muted text-muted">
          <tr>
            <th className="px-4 py-3 text-left font-semibold">Name</th>
            <th className="px-4 py-3 text-left font-semibold">Email</th>
            <th className="px-4 py-3 text-left font-semibold">Role</th>
            <th className="px-4 py-3 text-left font-semibold">Joined</th>
            <th className="px-4 py-3 text-right font-semibold">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {members.map((m) => (
            <tr key={m._id} className="bg-surface hover:bg-surface-muted transition-colors">
              <td className="px-4 py-3 font-medium text-foreground">{m.name}</td>
              <td className="px-4 py-3 text-muted">{m.email}</td>
              <td className="px-4 py-3">
                <Badge tone="brand">{m.role}</Badge>
              </td>
              <td className="px-4 py-3 text-muted">{formatRelative(m.joinedAt)}</td>
              <td className="px-4 py-3 text-right">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void handleRemove(m._id)}
                  disabled={removingId === m._id}
                  className="text-danger hover:text-danger"
                  aria-label={`Remove ${m.name}`}
                >
                  <Trash2 className="size-4" />
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── Analytics tab ─────────────────────────────────────────────────────────────

function AnalyticsTab({ orgId }: { orgId: string }) {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['org-analytics', orgId],
    queryFn: () => fetchOrgAnalytics(orgId),
  })

  if (isLoading) {
    return <Skeleton className="h-64 w-full" />
  }

  if (isError) {
    return <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />
  }

  const stats = data?.courseStats ?? []

  if (stats.length === 0) {
    return (
      <EmptyState
        icon={<TrendingUp className="size-7" />}
        title="No course data"
        description="Analytics will appear once courses have enrollments."
      />
    )
  }

  const chartData = stats.map((s) => ({
    name: s.title.length > 20 ? `${s.title.slice(0, 18)}…` : s.title,
    Enrolled: s.enrolledCount,
    'Completion %': Math.round(s.completionRate),
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Course Performance</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={chartData} margin={{ top: 4, right: 16, bottom: 24, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--color-muted)' }} angle={-25} textAnchor="end" />
            <YAxis tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
            <Tooltip contentStyle={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 12, color: 'var(--color-muted)' }} />
            <Bar dataKey="Enrolled" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Completion %" fill="var(--color-success)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

// ── Bulk Enroll tab ───────────────────────────────────────────────────────────

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function parseEmailsFromText(text: string): string[] {
  return text
    .split(/[\n,;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
}

function parseEmailsFromCsv(content: string): string[] {
  const emails: string[] = []
  for (const cell of content.split(/[\n,;"\s]+/)) {
    const v = cell.trim().toLowerCase()
    if (EMAIL_RE.test(v)) emails.push(v)
  }
  return [...new Set(emails)]
}

function BulkEnrollTab({ orgId, courses }: { orgId: string; courses: { _id: string; title: string }[] }) {
  const [rawText, setRawText] = useState('')
  const [selectedCourse, setSelectedCourse] = useState(courses[0]?._id ?? '')
  const [parsedEmails, setParsedEmails] = useState<string[]>([])
  const fileRef = useRef<HTMLInputElement>(null)

  const mutation = useMutation({
    mutationFn: (vars: { emails: string[]; courseId: string }) =>
      bulkEnroll(orgId, vars.emails, vars.courseId),
  })

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setRawText(e.target.value)
    setParsedEmails(parseEmailsFromText(e.target.value))
  }

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (evt) => {
      const content = evt.target?.result as string
      const emails = parseEmailsFromCsv(content)
      setParsedEmails(emails)
      setRawText(emails.join('\n'))
    }
    reader.readAsText(file)
  }

  const validEmails = parsedEmails.filter((e) => EMAIL_RE.test(e))
  const invalidEmails = parsedEmails.filter((e) => !EMAIL_RE.test(e))

  const handleSubmit = () => {
    if (!selectedCourse || validEmails.length === 0) return
    mutation.mutate({ emails: validEmails, courseId: selectedCourse })
  }

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Input area */}
      <Card>
        <CardHeader>
          <CardTitle>Paste Emails or Upload CSV</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <textarea
            aria-label="Email addresses (one per line)"
            value={rawText}
            onChange={handleTextChange}
            placeholder="student@example.com&#10;another@example.com"
            rows={6}
            className="w-full resize-y rounded-xl border border-border bg-surface-muted p-3 text-sm text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => fileRef.current?.click()}
              type="button"
            >
              <Upload className="mr-2 size-4" />
              Upload CSV
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv,text/plain"
              className="hidden"
              onChange={handleFileChange}
            />
            <span className="text-xs text-muted">Accepts .csv or .txt files</span>
          </div>

          {/* Course selector */}
          {courses.length > 0 ? (
            <div className="space-y-1">
              <label htmlFor="bulk-course" className="block text-sm font-medium text-foreground">
                Target course
              </label>
              <select
                id="bulk-course"
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              >
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>{c.title}</option>
                ))}
              </select>
            </div>
          ) : (
            <p className="text-sm text-muted">No courses linked to this organization.</p>
          )}
        </CardContent>
      </Card>

      {/* Preview table */}
      {parsedEmails.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Preview ({parsedEmails.length} emails)</CardTitle>
            <div className="flex gap-2 text-xs">
              <Badge tone="success">{validEmails.length} valid</Badge>
              {invalidEmails.length > 0 && <Badge tone="danger">{invalidEmails.length} invalid</Badge>}
            </div>
          </CardHeader>
          <CardContent className="max-h-56 overflow-y-auto">
            <ul className="space-y-1">
              {parsedEmails.map((email) => (
                <li key={email} className="flex items-center gap-2 text-sm">
                  <span className={EMAIL_RE.test(email) ? 'text-success' : 'text-danger'}>
                    {EMAIL_RE.test(email) ? '✓' : '✗'}
                  </span>
                  <span className={EMAIL_RE.test(email) ? 'text-foreground' : 'text-danger line-through'}>{email}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Submit */}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          onClick={handleSubmit}
          disabled={validEmails.length === 0 || !selectedCourse || mutation.isPending}
        >
          {mutation.isPending ? 'Enrolling…' : `Enroll ${validEmails.length} Student${validEmails.length !== 1 ? 's' : ''}`}
        </Button>
      </div>

      {/* Results */}
      {mutation.isSuccess && mutation.data && (
        <Card>
          <CardContent className="space-y-2">
            <p className="font-semibold text-foreground">Enrollment Results</p>
            <div className="flex flex-wrap gap-3 text-sm">
              <span className="text-success">✓ {mutation.data.enrolled} enrolled</span>
              <span className="text-muted">⤼ {mutation.data.skipped} skipped</span>
              {mutation.data.errors.length > 0 && (
                <span className="text-danger">✗ {mutation.data.errors.length} errors</span>
              )}
            </div>
            {mutation.data.errors.length > 0 && (
              <ul className="mt-2 space-y-0.5 text-xs text-danger">
                {mutation.data.errors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {mutation.isError && (
        <ErrorState message={getErrorMessage(mutation.error)} />
      )}
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export function OrgDetailPage() {
  const { id = '' } = useParams<{ id: string }>()

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['organization', id],
    queryFn: () => fetchOrganization(id),
    enabled: Boolean(id),
  })

  const org = data?.organization

  if (isLoading) {
    return (
      <div className="space-y-6 p-4 sm:p-6 lg:p-8">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-6 w-32" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}><CardContent><Skeleton className="h-16 w-full" /></CardContent></Card>
          ))}
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />
      </div>
    )
  }

  if (!org) return null

  const tabs = [
    {
      id: 'overview',
      label: 'Overview',
      content: <OverviewTab orgId={id} />,
    },
    {
      id: 'members',
      label: 'Members',
      content: <MembersTab orgId={id} />,
    },
    {
      id: 'analytics',
      label: 'Analytics',
      content: <AnalyticsTab orgId={id} />,
    },
    {
      id: 'bulk-enroll',
      label: 'Bulk Enroll',
      content: <BulkEnrollTab orgId={id} courses={org.courses} />,
    },
  ]

  const seatPct = org.maxSeats > 0 ? (org.usedSeats / org.maxSeats) * 100 : 0

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Back link */}
      <Link
        to="/org-admin"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground transition-colors"
      >
        <ArrowLeft className="size-4" />
        All Organizations
      </Link>

      {/* Header */}
      <div className="flex flex-wrap items-start gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-foreground">{org.name}</h1>
            <Badge tone={org.isActive ? 'success' : 'neutral'}>
              {org.isActive ? 'Active' : 'Inactive'}
            </Badge>
            <Badge tone="brand">{org.plan}</Badge>
          </div>
          {org.domain && (
            <p className="mt-1 text-sm text-muted">{org.domain}</p>
          )}
        </div>
        <div className="w-full sm:w-56 space-y-1">
          <div className="flex justify-between text-xs text-muted">
            <span>Seats</span>
            <span>{org.usedSeats} / {org.maxSeats}</span>
          </div>
          <Progress value={seatPct} label={`Seat usage: ${org.usedSeats} of ${org.maxSeats}`} />
        </div>
      </div>

      {/* Tabs */}
      <Tabs items={tabs} label="Organization sections" />
    </div>
  )
}
