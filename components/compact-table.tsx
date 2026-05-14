"use client"

import { cn } from "@/lib/utils"

interface Column<T> {
  key: string
  header: string
  width?: string
  render?: (item: T) => React.ReactNode
  className?: string
}

interface CompactTableProps<T> {
  data: T[]
  columns: Column<T>[]
  onRowClick?: (item: T) => void
  className?: string
}

export function CompactTable<T extends Record<string, unknown>>({
  data,
  columns,
  onRowClick,
  className
}: CompactTableProps<T>) {
  return (
    <div className={cn("overflow-x-auto", className)}>
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-border/50">
            {columns.map((col) => (
              <th
                key={col.key}
                className={cn(
                  "text-left py-2 px-2 text-muted-foreground font-medium",
                  col.width,
                  col.className
                )}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((item, index) => (
            <tr
              key={index}
              onClick={() => onRowClick?.(item)}
              className={cn(
                "border-b border-border/30 last:border-0 transition-colors",
                onRowClick && "cursor-pointer hover:bg-accent/50"
              )}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={cn("py-2 px-2 text-foreground", col.className)}
                >
                  {col.render
                    ? col.render(item)
                    : String(item[col.key] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function CompactTableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-2">
      <div className="flex gap-2 py-2 border-b border-border/50">
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="h-3 flex-1 skeleton-shimmer rounded-sm" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-2 py-2 border-b border-border/30">
          {Array.from({ length: cols }).map((_, j) => (
            <div key={j} className="h-3 flex-1 skeleton-shimmer rounded-sm" />
          ))}
        </div>
      ))}
    </div>
  )
}
