import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronRight, Users } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { Field } from '@/components/ui/Field'
import { getErrorMessage } from '@/lib/api'
import { fetchLinkedStudents } from './api'
import { extractInviteToken, PERMISSION_OPTIONS } from './helpers'

function StudentCardSkeleton() {
  return (
    <Card>
      <CardContent className="space-y-3 py-6">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-4 w-20 rounded-full" />
      </CardContent>
    </Card>
  )
}

export function GuardianDashboardPage() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const token = extractInviteToken(code)

  const query = useQuery({ queryKey: ['guardian', 'students'], queryFn: () => fetchLinkedStudents() })
  const students = query.data ?? []

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">My students</h1>
        <p className="mt-1 text-muted">Follow the learning progress of students who invited you.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Got an invite?</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={(e) => {
              e.preventDefault()
              if (token) navigate(`/guardian/accept/${token}`)
            }}
          >
            <div className="flex-1">
              <Field
                label="Invite link or code"
                placeholder="Paste the link the student sent you"
                autoComplete="off"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>
            <Button type="submit" size="lg" disabled={!token}>
              Continue
            </Button>
          </form>
        </CardContent>
      </Card>

      {query.isPending && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <StudentCardSkeleton key={i} />
          ))}
        </div>
      )}

      {query.isError && <ErrorState message={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />}

      {query.data && students.length === 0 && (
        <EmptyState
          icon={<Users className="size-7" />}
          title="No students linked to your account yet"
          description="Ask the student to invite you from their My Guardians page, then paste the invite link above."
        />
      )}

      {students.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {students.map((s) => {
            if (!s.student) return null
            return (
              <Link
                key={s.linkId}
                to={`/guardian/students/${s.student._id}`}
                className="group rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Card className="h-full transition-shadow duration-200 group-hover:shadow-float">
                  <CardHeader>
                    <div className="min-w-0">
                      <CardTitle className="truncate transition-colors group-hover:text-primary">{s.student.name}</CardTitle>
                      {s.student.email && <p className="mt-0.5 truncate text-sm text-muted">{s.student.email}</p>}
                    </div>
                    <ChevronRight className="size-5 shrink-0 text-muted transition-colors group-hover:text-primary" aria-hidden="true" />
                  </CardHeader>
                  <CardContent className="flex flex-wrap gap-2 pt-3">
                    <Badge tone="brand">{s.relationship}</Badge>
                    {PERMISSION_OPTIONS.filter((o) => s.permissions[o.key]).map((o) => (
                      <Badge key={o.key}>{o.label}</Badge>
                    ))}
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}