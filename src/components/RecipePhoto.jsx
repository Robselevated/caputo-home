import { Utensils } from 'lucide-react'
import { Photo } from './ui/Photo'

// A recipe's own photo, cropped to fill the box `className` gives it. With no
// photo, or one that will not load, the box shows a plain icon.
export function RecipePhoto({ src, size, alt = '', iconSize = 22, loading = 'lazy', className = '' }) {
  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden bg-control text-olive ${className}`}>
      <Photo
        src={src}
        size={size}
        alt={alt}
        loading={loading}
        fallback={<Utensils size={iconSize} aria-hidden="true" />}
        className="h-full w-full object-cover"
      />
    </span>
  )
}
