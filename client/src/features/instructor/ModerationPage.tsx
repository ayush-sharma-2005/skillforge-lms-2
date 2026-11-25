import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, EyeOff, Flag, MessageSquareReply, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { Select } from '@/components/ui/Select'
import { getErrorMessage } from '@/lib/api'
import { formatDateTime } from '@/lib/format'
import { fetchInstructorDashboard } from './api'
import {
  deleteDiscussion,
  fetchFlaggedDiscussions,
  moderateDiscussion,
  replyToDiscussion,
  type FlaggedDiscussion,
} from './moderationApi'

function FlaggedCard({ item, onChanged }: { item: FlaggedDiscussion; onChanged: () => void }) {
  const [replyOpen, setReplyOpen] = useState(false)
  const [reply, setReply] = useState('')

  const moderate = useMutation({
    mutationFn: (status: 'active' | 'hidden') => moderateDiscussion(item._id, { status }),
    onSuccess: (_data, status) => {
      toast.success(status === 'active' ? 'Post approved and visible again' : 'Post hidden from students')
      onChanged()
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })

  const remove = useMutation({
    mutationFn: () => deleteDiscussion(item._id),
    onSuccess: () => {
      toast.success('Post deleted')
      onChanged()
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })

  const send = useMutation({
    mutationFn: () => replyToDiscussion(item._id, reply.trim()),
    onSuccess: () => {
      toast.success('Reply posted as instructor')
      setReply('')
      setReplyOpen(false)
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })

  const busy = moderate.isPending || remove.isPending

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="danger">Flagged</Badge>
          {item.parentDiscussionId && <Badge>Reply</Badge>}
          <span className="text-sm text-muted">
            {item.user?.name ?? 'Unknown user'} · {item.lesson?.title ?? 'Unknown lesson'} · {formatDateTime(item.createdAt)}
          </span>
        </div>

        <p className="whitespace-pre-wrap rounded-xl bg-surface-muted p-4 text-foreground">{item.content}</p>

        <div>
          <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <Flag className="size-4 text-danger" aria-hidden="true" />
            {item.reports.length} {item.reports.length === 1 ? 'report' : 'reports'}
          </p>
          <ul className="space-y-1 text-sm text-muted">
            {item.reports.map((r, i) => (
              <li key={i}>
                <span className="font-medium text-foreground">{r.reportedBy?.name ?? 'Someone'}:</span> {r.reason}
              </li>
            ))}
          </ul>
        </div>

        {replyOpen && (
          <div className="space-y-2">
            <label htmlFor={`reply-${item._id}`} className="block text-sm font-medium text-foreground">
              Your reply
            </label>
            <textarea
              id={`reply-${item._id}`}
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              rows={3}
              maxLength={2000}
              className="w-full rounded-xl border border-border-strong bg-surface p-3 text-foreground focus:border-ring focus:outline-none focus:ring-4 focus:ring-ring/20"
              placeholder="Write a reply that will show as an instructor answer"
            />
            <Button size="sm" loading={send.isPending} disabled={reply.trim().length < 2} onClick={() => send.mutate()}>
              Post reply
            </Button>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => moderate.mutate('active')}>
            <CheckCircle2 className="size-4" aria-hidden="true" /> Keep (approve)
          </Button>
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => moderate.mutate('hidden')}>
            <EyeOff className="size-4" aria-hidden="true" /> Hide
          </Button>
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => setReplyOpen((open) => !open)}>
            <MessageSquareReply className="size-4" aria-hidden="true" /> Reply
          </Button>
          <Button
            size="sm"
            variant="danger"
            disabled={busy}
            onClick={() => {
              if (window.confirm('Delete this post and its replies? This cannot be undone.')) remove.mutate()
            }}
          >
            <Trash2 className="size-4" aria-hidden="true" /> Delete
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export function ModerationPage() {
  const queryClient = useQueryClient()
  const [selected, setSelected] = useState('')

  const coursesQuery = useQuery({ queryKey: ['instructor', 'dashboard'], queryFn: fetchInstructorDashboard })
  const courses = coursesQuery.data?.courses ?? []
  const courseId = selected || courses[0]?.courseId || ''

  const flaggedQuery = useQuery({
    queryKey: ['moderation', courseId],
    enabled: Boolean(courseId),
    queryFn: () => fetchFlaggedDiscussions(courseId),
  })

  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['moderation', courseId] })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Discussion moderation</h1>
        <p className="mt-1 text-muted">Review posts that students reported in your courses.</p>
      </div>

      {coursesQuery.isPending && <Skeleton className="h-11 max-w-sm rounded-xl" />}
      {coursesQuery.isError && (
        <ErrorState message={getErrorMessage(coursesQuery.error)} onRetry={() => void coursesQuery.refetch()} />
      )}

      {coursesQuery.data && courses.length === 0 && (
        <EmptyState icon={<Flag className="size-7" />} title="No courses yet" description="Create a course first. Reported posts will show up here." />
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

          {flaggedQuery.isPending && <Skeleton className="h-48 rounded-2xl" />}
          {flaggedQuery.isError && (
            <ErrorState message={getErrorMessage(flaggedQuery.error)} onRetry={() => void flaggedQuery.refetch()} />
          )}

          {flaggedQuery.data && flaggedQuery.data.length === 0 && (
            <EmptyState
              icon={<CheckCircle2 className="size-7" />}
              title="Nothing to review"
              description="No reported posts in this course. Great!"
            />
          )}

          <div className="space-y-4">
            {flaggedQuery.data?.map((item) => (
              <FlaggedCard key={item._id} item={item} onChanged={refresh} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}