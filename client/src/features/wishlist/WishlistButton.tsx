import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Heart } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/context/AuthContext'
import { fetchWishlist, addToWishlist, removeFromWishlist } from './api'

export function WishlistButton({ courseId }: { courseId: string }) {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: ['wishlist'],
    queryFn: fetchWishlist,
    enabled: Boolean(user && user.role === 'student'),
  })

  const isSaved = Boolean(data?.wishlist?.some((item) => item.course?._id === courseId))

  const toggleMutation = useMutation({
    mutationFn: () => (isSaved ? removeFromWishlist(courseId) : addToWishlist(courseId)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] })
      toast.success(isSaved ? 'Removed from wishlist' : 'Saved to wishlist')
    },
    onError: () => {
      toast.error('Could not update wishlist')
    },
  })

  if (!user || user.role !== 'student') return null

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        toggleMutation.mutate()
      }}
      disabled={toggleMutation.isPending}
      className="flex size-9 items-center justify-center rounded-xl border border-border bg-surface text-muted hover:text-danger hover:border-danger/30 transition-colors shadow-soft"
      title={isSaved ? 'Remove from Wishlist' : 'Add to Wishlist'}
    >
      <Heart className={`size-4 transition-transform ${isSaved ? 'fill-danger text-danger scale-110' : ''}`} />
    </button>
  )
}
