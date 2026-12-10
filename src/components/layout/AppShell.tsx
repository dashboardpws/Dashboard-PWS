import { useCallback, useState } from 'react'
import type { ReactNode } from 'react'
import { PushOtomatis } from '@/components/notifikasi/PushOtomatis'
import { NotifikasiToast } from '@/components/notifikasi/NotifikasiToast'
import { Topbar } from './Topbar'
import { Sidebar } from './Sidebar'
import { BottomNav } from './BottomNav'

export interface AppShellProps {
  children: ReactNode
}

export function AppShell({ children }: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false)
  const toggle = useCallback(() => setCollapsed((c) => !c), [])

  return (
    <div className="flex min-h-screen bg-canvas">
      <PushOtomatis />
      <NotifikasiToast />
      <Sidebar collapsed={collapsed} onToggleCollapsed={toggle} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="app-shell-content min-w-0 flex-1 bg-canvas px-4 pb-24 pt-5 md:px-8 md:pb-10 md:pt-8">
          {children}
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
