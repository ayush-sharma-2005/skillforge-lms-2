import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { FileText, Download, FileCode, FileArchive, Paperclip } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { EmptyState, Skeleton } from '@/components/ui/Feedback'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/api'
import { fetchCourseResources, downloadResource, type CourseResource } from './api'

interface ResourcesListProps {
  courseId: string
  canDownload: boolean
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`
}

function getFileIcon(fileType: string) {
  const ft = fileType.toLowerCase()
  if (ft.includes('pdf')) return <FileText className="size-5 text-danger" />
  if (ft.includes('zip') || ft.includes('tar') || ft.includes('gz')) return <FileArchive className="size-5 text-warning" />
  if (ft.includes('js') || ft.includes('ts') || ft.includes('py') || ft.includes('code')) return <FileCode className="size-5 text-primary" />
  return <Paperclip className="size-5 text-muted" />
}

export function ResourcesList({ courseId, canDownload }: ResourcesListProps) {
  const { data, isLoading } = useQuery({
    queryKey: ['course-resources', courseId],
    queryFn: () => fetchCourseResources(courseId),
    enabled: Boolean(courseId),
  })

  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  const onDownload = async (resourceId: string) => {
    setDownloadingId(resourceId)
    try {
      await downloadResource(resourceId)
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not download this file'))
    } finally {
      setDownloadingId(null)
    }
  }

  const resources = data?.resources ?? []

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl" />
        ))}
      </div>
    )
  }

  if (resources.length === 0) {
    return (
      <EmptyState
        icon={<Paperclip className="size-8" />}
        title="No downloadable resources"
        description="The instructor has not attached any supplemental files to this course yet."
      />
    )
  }

  return (
    <div className="divide-y divide-border rounded-2xl border border-border bg-surface overflow-hidden shadow-soft">
      {resources.map((res: CourseResource) => (
        <div key={res._id} className="flex items-center justify-between p-4 hover:bg-surface-muted/30 transition-colors">
          <div className="flex items-center gap-3.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-muted">
              {getFileIcon(res.fileType)}
            </div>
            <div>
              <p className="font-semibold text-foreground text-sm">{res.title}</p>
              <div className="flex items-center gap-3 text-xs text-muted mt-0.5">
                <span className="uppercase">{res.fileType}</span>
                {res.fileSize > 0 && <span>• {formatBytes(res.fileSize)}</span>}
                {res.description && <span>• {res.description}</span>}
              </div>
            </div>
          </div>

          <div>
            {canDownload ? (
              <Button
                variant="secondary"
                size="sm"
                loading={downloadingId === res._id}
                onClick={() => void onDownload(res._id)}
              >
                <Download className="size-4" /> Download
              </Button>
            ) : (
              <span className="text-xs text-muted italic">Enroll to download</span>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}