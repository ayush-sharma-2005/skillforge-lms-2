import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Heart, BookOpen, Compass } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge, EmptyState, Skeleton } from '@/components/ui/Feedback'
import { buttonClasses } from '@/components/ui/buttonStyles'
import { formatPrice, levelLabels } from '@/lib/format'
import { fetchWishlist, type WishlistItem } from './api'
import { WishlistButton } from './WishlistButton'

export function WishlistPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['wishlist'],
    queryFn: fetchWishlist,
  })

  const items = data?.wishlist ?? []

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">My Wishlist</h1>
        <p className="mt-1 text-muted">Courses you have bookmarked for later.</p>
      </div>

      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-2xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Heart className="size-8 text-muted" />}
          title="Your wishlist is empty"
          description="Browse courses and click the heart icon to save them for later."
          action={
            <Link to="/courses" className={buttonClasses()}>
              <Compass className="size-4" /> Browse Catalog
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item: WishlistItem) => {
            const course = item.course
            if (!course) return null
            return (
              <Card key={item._id} className="flex flex-col overflow-hidden group">
                <div className="relative h-44 w-full bg-surface-muted overflow-hidden">
                  {course.thumbnail ? (
                    <img
                      src={course.thumbnail}
                      alt={course.title}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-muted">
                      <BookOpen className="size-8" />
                    </div>
                  )}
                  <div className="absolute top-3 right-3">
                    <WishlistButton courseId={course._id} />
                  </div>
                </div>

                <CardContent className="flex flex-1 flex-col justify-between gap-4 p-5">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge tone="brand">{course.category}</Badge>
                      <Badge tone="neutral">{levelLabels[course.level] ?? course.level}</Badge>
                    </div>
                    <h3 className="line-clamp-2 font-bold text-foreground group-hover:text-primary transition-colors">
                      {course.title}
                    </h3>
                    <p className="line-clamp-2 text-xs text-muted">
                      {course.shortDescription || course.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-border pt-3">
                    <span className="font-extrabold text-foreground text-lg">
                      {formatPrice(course.price)}
                    </span>
                    <Link
                      to={`/courses/${course._id}`}
                      className={buttonClasses({ size: 'sm' })}
                    >
                      View Details
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
