import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { FolderOpen } from 'lucide-react'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { Select } from '@/components/ui/Select'
import { Tabs } from '@/components/ui/Tabs'
import { getErrorMessage } from '@/lib/api'
import { fetchInstructorDashboard } from './api'
import { AccessibilityPanel } from './AccessibilityPanel'
import { ResourcesPanel } from './ResourcesPanel'

export function ContentToolsPage() {
  const [selected, setSelected] = useState('')
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['instructor', 'dashboard'],
    queryFn: fetchInstructorDashboard,
  })

  const courses = data?.courses ?? []
  const courseId = selected || courses[0]?.courseId || ''

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Content tools</h1>
        <p className="mt-1 text-muted">Manage downloadable resources, captions, transcripts and release schedules.</p>
      </div>

      {isPending && <Skeleton className="h-11 max-w-sm rounded-xl" />}
      {isError && <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />}

      {data && courses.length === 0 && (
        <EmptyState icon={<FolderOpen className="size-7" />} title="No courses yet" description="Create a course first, then come back to add resources and accessibility content." />
      )}

      {courses.length > 0 && (
        <>
          <div className="max-w-sm">
            <Select label="Course" value={courseId} onChange={(e) => setSelected(e.target.value)}>
              {courses.map((c) => (
                <option key={c.courseId} value={c.courseId}>
                  {c.title}
                </option>
              ))}
            </Select>
          </div>

          <Tabs
            label="Content tools"
            items={[
              { id: 'resources', label: 'Resources', content: <div className="pt-6"><ResourcesPanel key={courseId} courseId={courseId} /></div> },
              {
                id: 'accessibility',
                label: 'Accessibility & schedule',
                content: <div className="pt-6"><AccessibilityPanel key={courseId} courseId={courseId} /></div>,
              },
            ]}
          />
        </>
      )}
    </div>
  )
}