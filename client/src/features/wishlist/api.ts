import { api } from '@/lib/api'
import type { Course } from '@/types'

export interface WishlistItem {
  _id: string
  course: Course
  addedAt: string
}

export function fetchWishlist(): Promise<{ wishlist: WishlistItem[] }> {
  return api.get<{ wishlist: WishlistItem[] }>('/wishlist')
}

export function addToWishlist(courseId: string): Promise<{ success: boolean }> {
  return api.post<{ success: boolean }>(`/wishlist/${courseId}`)
}

export function removeFromWishlist(courseId: string): Promise<{ success: boolean }> {
  return api.del<{ success: boolean }>(`/wishlist/${courseId}`)
}
