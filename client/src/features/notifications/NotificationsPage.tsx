import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge, EmptyState, Skeleton } from '@/components/ui/Feedback'
import { formatDateTime } from '@/lib/format'
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type AppNotification,
} from './api'

export function NotificationsPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data, isLoading } = useQuery({
    queryKey: ['notifications', 'all'],
    queryFn: () => fetchNotifications(100),
  })
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['notifications'] })
  const readOne = useMutation({ mutationFn: markNotificationRead, onSuccess: refresh })
  const readAll = useMutation({ mutationFn: markAllNotificationsRead, onSuccess: refresh })

  const items = data?.notifications ?? []
  const unread = data?.unreadCount ?? 0

  const open = (item: AppNotification) => {
    if (!item.readAt) readOne.mutate(item._id)
    if (item.link) navigate(item.link)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Notifications</h1>
          <p className="mt-1 text-muted">Grades, new submissions aur deadlines ki updates.</p>
        </div>
        <Button variant="secondary" disabled={unread === 0 || readAll.isPending} onClick={() => readAll.mutate()}>
          Mark all read
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-40 rounded-2xl" />
      ) : items.length === 0 ? (
        <EmptyState icon={<Bell className="size-6" />} title="Koi notification nahi" description="Jab kuch naya hoga yahan dikhega." />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item._id}>
              <CardContent className="p-0">
                <button type="button" onClick={() => open(item)} className="flex w-full items-start justify-between gap-4 p-4 text-left">
                  <span>
                    <span className="block font-semibold text-foreground">{item.title}</span>
                    <span className="block text-sm text-muted">{item.message}</span>
                    <span className="mt-1 block text-xs text-muted">{formatDateTime(item.createdAt)}</span>
                  </span>
                  {!item.readAt && <Badge tone="brand">New</Badge>}
                </button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
