// Placeholder tiles for the first paint before any cached data exists.
export function TileSkeleton({ rows = 3 }) {
  return (
    <div className="flex flex-col gap-[7px] rounded-store bg-hairline p-3.5" aria-hidden="true">
      <div className="mb-2 h-[18px] w-28 rounded-full bg-track" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-11 rounded-row bg-ground" />
      ))}
    </div>
  )
}

export function ListSkeleton() {
  return (
    <div className="flex flex-col gap-3.5 animate-pulse">
      <TileSkeleton rows={3} />
      <TileSkeleton rows={2} />
    </div>
  )
}
