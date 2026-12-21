import type { ReactNode } from 'react'

export function RoutePending({ children }: { children: ReactNode }) {
  return <p className="p-4 text-sm text-muted">{children}</p>
}
