import { api } from '@/lib/api'

export type NotificationType = 'grade_received' | 'new_submission' | 'deadline_tomorrow'

export interface AppNotification {
  _id: string
  type: NotificationType
  title: string
  message: string
  link?: string
  readAt: string | null
  createdAt: string
}

export interface NotificationList {
  notifications: AppNotification[]
  unreadCount: number
}

export function fetchNotifications(limit = 20): Promise<NotificationList> {
  return api.get<NotificationList>('/notifications', { limit })
}

export function fetchUnreadCount(): Promise<{ unreadCount: number }> {
  return api.get<{ unreadCount: number }>('/notifications/unread-count')
}

export function markNotificationRead(id: string): Promise<AppNotification> {
  return api.patch<AppNotification>(`/notifications/${id}/read`)
}

export function markAllNotificationsRead(): Promise<{ unreadCount: number }> {
  return api.patch<{ unreadCount: number }>('/notifications/read-all')
}
