import { useEffect, useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { UserX, Users } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { FilterBar, type FilterChip } from '@/components/ui/FilterBar'
import { Pagination } from '@/components/ui/Pagination'
import { SearchInput } from '@/components/ui/SearchInput'
import { Select } from '@/components/ui/Select'
import { useAuth } from '@/context/AuthContext'
import { getErrorMessage } from '@/lib/api'
import { formatDateTime, roleLabels } from '@/lib/format'
import { fetchAdminUsers, setUserActive } from './api'
import type { AdminUser, UserFilters } from './types'

const EMPTY_FILTERS: UserFilters = { page: 1, search: '', role: '', status: '' }

export function AdminUsersPage() {
  const { user: me } = useAuth()
  const queryClient = useQueryClient()
  const [filters, setFilters] = useState<UserFilters>(EMPTY_FILTERS)
  const [searchText, setSearchText] = useState('')

  // Wait a moment after typing before asking the server.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = searchText.trim()
      setFilters((f) => (f.search === next ? f : { ...f, search: next, page: 1 }))
    }, 350)
    return () => window.clearTimeout(timer)
  }, [searchText])

  const query = useQuery({
    queryKey: ['admin', 'users', filters],
    queryFn: ({ signal }) => fetchAdminUsers(filters, signal),
    placeholderData: keepPreviousData,
  })

  const toggle = useMutation({
    mutationFn: (input: { user: AdminUser; isActive: boolean }) => setUserActive(input.user._id, input.isActive),
    onSuccess: (_data, input) => {
      toast.success(input.isActive ? `${input.user.name} activated` : `${input.user.name} deactivated`)
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] })
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })

  const onToggle = (user: AdminUser) => {
    if (user.isActive && !window.confirm(`Deactivate ${user.name}? They will not be able to sign in.`)) return
    toggle.mutate({ user, isActive: !user.isActive })
  }

  const chips: FilterChip[] = []
  if (filters.search) {
    chips.push({
      key: 'search',
      label: `Search: ${filters.search}`,
      onRemove: () => {
        setSearchText('')
        setFilters((f) => ({ ...f, search: '', page: 1 }))
      },
    })
  }
  if (filters.role) {
    chips.push({
      key: 'role',
      label: `Role: ${roleLabels[filters.role] ?? filters.role}`,
      onRemove: () => setFilters((f) => ({ ...f, role: '', page: 1 })),
    })
  }
  if (filters.status) {
    chips.push({
      key: 'status',
      label: filters.status === 'active' ? 'Active only' : 'Inactive only',
      onRemove: () => setFilters((f) => ({ ...f, status: '', page: 1 })),
    })
  }

  const data = query.data

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Users</h1>
        <p className="mt-1 text-muted">Find people and switch accounts on or off. Deactivated users cannot sign in.</p>
      </div>

      <FilterBar
        chips={chips}
        onClear={() => {
          setSearchText('')
          setFilters(EMPTY_FILTERS)
        }}
      >
        <SearchInput label="Search" value={searchText} onChange={setSearchText} placeholder="Name or email" />
        <Select
          label="Role"
          value={filters.role}
          active={filters.role !== ''}
          onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value as UserFilters['role'], page: 1 }))}
        >
          <option value="">All roles</option>
          <option value="student">Student</option>
          <option value="instructor">Instructor</option>
          <option value="admin">Admin</option>
        </Select>
        <Select
          label="Status"
          value={filters.status}
          active={filters.status !== ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as UserFilters['status'], page: 1 }))}
        >
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </Select>
      </FilterBar>

      {query.isPending && <Skeleton className="h-72 rounded-2xl" />}
      {query.isError && <ErrorState message={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />}

      {data && data.users.length === 0 && (
        <EmptyState
          icon={<Users className="size-7" />}
          title="No users found"
          description="Try a different name or email, or clear the filters."
        />
      )}

      {data && data.users.length > 0 && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <caption className="sr-only">Platform users</caption>
              <thead className="border-b border-border bg-surface-muted/60 text-muted">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">Name</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Role</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Joined</th>
                  <th scope="col" className="px-5 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.users.map((u) => {
                  const isSelf = u._id === me?.id
                  return (
                    <tr key={u._id}>
                      <td className="px-5 py-3">
                        <span className="block font-semibold text-foreground">{u.name}</span>
                        <span className="block text-muted">{u.email}</span>
                      </td>
                      <td className="px-5 py-3">
                        <Badge tone="brand">{roleLabels[u.role] ?? u.role}</Badge>
                      </td>
                      <td className="px-5 py-3">
                        <Badge tone={u.isActive ? 'success' : 'danger'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>
                      </td>
                      <td className="px-5 py-3 text-muted">{u.createdAt ? formatDateTime(u.createdAt) : '-'}</td>
                      <td className="px-5 py-3 text-right">
                        <Button
                          size="sm"
                          variant={u.isActive ? 'secondary' : 'primary'}
                          disabled={toggle.isPending || (isSelf && u.isActive)}
                          title={isSelf && u.isActive ? 'You cannot deactivate your own account' : undefined}
                          aria-label={`${u.isActive ? 'Deactivate' : 'Activate'} ${u.name}`}
                          onClick={() => onToggle(u)}
                        >
                          {u.isActive && <UserX className="size-4" aria-hidden="true" />}
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-5 py-3 sm:flex-row">
            <p className="text-sm text-muted">
              {data.pagination.total.toLocaleString()} {data.pagination.total === 1 ? 'user' : 'users'} in total
            </p>
            <Pagination
              page={data.pagination.page}
              totalPages={data.pagination.totalPages}
              onChange={(page) => setFilters((f) => ({ ...f, page }))}
            />
          </div>
        </Card>
      )}
    </div>
  )
}