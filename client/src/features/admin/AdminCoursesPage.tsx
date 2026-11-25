import { useEffect, useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, EyeOff, Library, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { FilterBar, type FilterChip } from '@/components/ui/FilterBar'
import { Pagination } from '@/components/ui/Pagination'
import { SearchInput } from '@/components/ui/SearchInput'
import { Select } from '@/components/ui/Select'
import { getErrorMessage } from '@/lib/api'
import { formatDateTime } from '@/lib/format'
import { approveCourse, deleteAdminCourse, fetchAdminCourses, rejectCourse } from './api'
import type { AdminCourse, CourseFilters } from './types'

const EMPTY_FILTERS: CourseFilters = { page: 1, search: '', status: '' }

function formatPrice(price: number): string {
  return price > 0 ? `$${price.toLocaleString()}` : 'Free'
}

type CourseAction = { kind: 'approve' | 'unpublish' | 'delete'; course: AdminCourse }

export function AdminCoursesPage() {
  const queryClient = useQueryClient()
  const [filters, setFilters] = useState<CourseFilters>(EMPTY_FILTERS)
  const [searchText, setSearchText] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = searchText.trim()
      setFilters((f) => (f.search === next ? f : { ...f, search: next, page: 1 }))
    }, 350)
    return () => window.clearTimeout(timer)
  }, [searchText])

  const query = useQuery({
    queryKey: ['admin', 'courses', filters],
    queryFn: ({ signal }) => fetchAdminCourses(filters, signal),
    placeholderData: keepPreviousData,
  })

  const act = useMutation({
    mutationFn: ({ kind, course }: CourseAction) => {
      if (kind === 'approve') return approveCourse(course._id)
      if (kind === 'unpublish') return rejectCourse(course._id)
      return deleteAdminCourse(course._id)
    },
    onSuccess: (_data, { kind, course }) => {
      const done = { approve: 'approved and published', unpublish: 'unpublished', delete: 'deleted' }[kind]
      toast.success(`"${course.title}" ${done}`)
      void queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] })
      void queryClient.invalidateQueries({ queryKey: ['courses'] })
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })

  const onDelete = (course: AdminCourse) => {
    if (!window.confirm(`Delete "${course.title}"? This cannot be undone.`)) return
    act.mutate({ kind: 'delete', course })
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
  if (filters.status) {
    chips.push({
      key: 'status',
      label: filters.status === 'published' ? 'Published only' : 'Unpublished only',
      onRemove: () => setFilters((f) => ({ ...f, status: '', page: 1 })),
    })
  }

  const data = query.data

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Courses</h1>
        <p className="mt-1 text-muted">Approve new courses, unpublish ones that need work, or remove them.</p>
      </div>

      <FilterBar
        chips={chips}
        onClear={() => {
          setSearchText('')
          setFilters(EMPTY_FILTERS)
        }}
      >
        <SearchInput label="Search" value={searchText} onChange={setSearchText} placeholder="Course title" />
        <Select
          label="Status"
          value={filters.status}
          active={filters.status !== ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as CourseFilters['status'], page: 1 }))}
        >
          <option value="">Any status</option>
          <option value="published">Published</option>
          <option value="unpublished">Unpublished</option>
        </Select>
      </FilterBar>

      {query.isPending && <Skeleton className="h-72 rounded-2xl" />}
      {query.isError && <ErrorState message={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />}

      {data && data.courses.length === 0 && (
        <EmptyState
          icon={<Library className="size-7" />}
          title="No courses found"
          description="Try a different title, or clear the filters."
        />
      )}

      {data && data.courses.length > 0 && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <caption className="sr-only">Platform courses</caption>
              <thead className="border-b border-border bg-surface-muted/60 text-muted">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">Course</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Instructor</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Price</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Created</th>
                  <th scope="col" className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.courses.map((c) => (
                  <tr key={c._id}>
                    <td className="px-5 py-3">
                      <span className="block max-w-xs truncate font-semibold text-foreground">{c.title}</span>
                      <span className="block capitalize text-muted">
                        {c.category}, {c.level}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="block text-foreground">{c.instructor?.name ?? 'Unknown'}</span>
                      {c.instructor?.email && <span className="block text-muted">{c.instructor.email}</span>}
                    </td>
                    <td className="px-5 py-3 text-foreground">{formatPrice(c.price)}</td>
                    <td className="px-5 py-3">
                      <Badge tone={c.isPublished ? 'success' : 'warning'}>{c.isPublished ? 'Published' : 'Unpublished'}</Badge>
                    </td>
                    <td className="px-5 py-3 text-muted">{c.createdAt ? formatDateTime(c.createdAt) : '-'}</td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-2">
                        {c.isPublished ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={act.isPending}
                            aria-label={`Unpublish ${c.title}`}
                            onClick={() => act.mutate({ kind: 'unpublish', course: c })}
                          >
                            <EyeOff className="size-4" aria-hidden="true" /> Unpublish
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            disabled={act.isPending}
                            aria-label={`Approve ${c.title}`}
                            onClick={() => act.mutate({ kind: 'approve', course: c })}
                          >
                            <CheckCircle2 className="size-4" aria-hidden="true" /> Approve
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={act.isPending}
                          aria-label={`Delete ${c.title}`}
                          onClick={() => onDelete(c)}
                        >
                          <Trash2 className="size-4" aria-hidden="true" /> Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-5 py-3 sm:flex-row">
            <p className="text-sm text-muted">
              {data.pagination.total.toLocaleString()} {data.pagination.total === 1 ? 'course' : 'courses'} in total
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