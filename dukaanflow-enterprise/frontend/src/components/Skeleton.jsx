export function TableSkeleton({ rows = 5, columns = 7 }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <tr key={rowIndex} className="animate-pulse">
          {Array.from({ length: columns }).map((_, colIndex) => (
            <td key={colIndex} className="px-4 py-3">
              <div className="h-4 bg-secondary-200 rounded w-full max-w-xs" />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}

export function CardSkeleton({ count = 3 }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card p-6 animate-pulse">
          <div className="flex items-center justify-between">
            <div>
              <div className="h-4 bg-secondary-200 rounded w-3/4 mb-2" />
              <div className="h-8 bg-secondary-200 rounded w-1/2" />
            </div>
            <div className="h-12 w-12 bg-secondary-200 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function StatCardSkeleton() {
  return (
    <div className="card p-5 animate-pulse">
      <div className="flex items-center justify-between">
        <div>
          <div className="h-4 bg-secondary-200 rounded w-3/4 mb-2" />
          <div className="h-8 bg-secondary-200 rounded w-1/4" />
        </div>
        <div className="h-12 w-12 bg-secondary-200 rounded-xl" />
      </div>
    </div>
  )
}

export function ChartSkeleton({ height = 288 }) {
  return (
    <div className="card p-6 animate-pulse" style={{ height }}>
      <div className="h-6 bg-secondary-200 rounded w-1/4 mb-4" />
      <div className="h-full bg-secondary-200 rounded" />
    </div>
  )
}

export function FormFieldSkeleton({ label = true }) {
  return (
    <div className="space-y-2 animate-pulse">
      {label && <div className="h-4 bg-secondary-200 rounded w-1/3" />}
      <div className="h-10 bg-secondary-200 rounded" />
    </div>
  )
}

export function ListSkeleton({ count = 5 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="p-4 bg-secondary-50 rounded-lg animate-pulse">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="h-4 bg-secondary-200 rounded w-3/4 mb-2" />
              <div className="h-3 bg-secondary-200 rounded w-1/2" />
            </div>
            <div className="h-6 bg-secondary-200 rounded w-20" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function ModalSkeleton() {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-pulse">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh]">
        <div className="p-6 border-b border-secondary-200">
          <div className="h-6 bg-secondary-200 rounded w-1/3" />
        </div>
        <div className="p-6 space-y-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <FormFieldSkeleton key={i} />
          ))}
        </div>
      </div>
    </div>
  )
}

export function DashboardSkeleton() {
  return (
    <div aria-label="Loading dashboard" className="space-y-6 animate-pulse">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-3 h-3 w-28 rounded bg-secondary-200" />
          <div className="mb-2 h-8 w-72 max-w-full rounded bg-secondary-200" />
          <div className="h-4 w-64 max-w-full rounded bg-secondary-200" />
        </div>
        <div className="h-10 bg-secondary-200 rounded w-32" />
      </div>
      
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-secondary-200 p-5"><div className="mb-2 h-5 w-36 rounded bg-secondary-200" /><div className="h-4 w-64 rounded bg-secondary-200" /></div>
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="flex items-center justify-between gap-4 border-b border-secondary-100 p-5"><div className="flex-1"><div className="mb-2 h-4 w-3/4 rounded bg-secondary-200" /><div className="h-3 w-1/2 rounded bg-secondary-200" /></div><div className="h-9 w-24 rounded bg-secondary-200" /></div>)}
      </div>
    </div>
  )
}
