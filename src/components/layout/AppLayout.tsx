import type { ReactNode } from 'react'
import { Header } from './Header'

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-bg text-text">
      <Header />
      <main className="p-6 max-w-5xl mx-auto">{children}</main>
    </div>
  )
}
