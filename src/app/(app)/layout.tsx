import { Suspense } from 'react'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { getSites } from '@/lib/kloudspot'
import { RealtimeProvider } from '@/realtime/RealtimeProvider'

// Shell shared by Overview and Crowd Entries. Static parts render instantly; anything that
// needs the cookie or the URL streams in behind its own <Suspense>.
export default function AppLayout({ children }: LayoutProps<'/'>) {
  return (
    <RealtimeProvider>
      <div className="flex min-h-dvh flex-col md:flex-row">
        <Suspense fallback={<div className="h-[53px] border-b border-rule bg-surface md:h-dvh md:w-56 md:border-r" />}>
          <Sidebar />
        </Suspense>
        <div className="group/view min-w-0 flex-1 px-4 py-6 sm:px-8 lg:px-10">
          <Suspense fallback={<HeaderSkeleton />}>
            <SiteHeader />
          </Suspense>
          {/* Dimmed while the header loads another site or date: what is shown belongs to the old one. */}
          <main className="mt-8 transition-opacity group-has-[header[data-pending]]/view:opacity-50">{children}</main>
        </div>
      </div>
    </RealtimeProvider>
  )
}

async function SiteHeader() {
  const sites = await getSites()
  return <Header sites={sites} />
}

function HeaderSkeleton() {
  return (
    <div className="flex items-end justify-between border-b border-rule pb-5" aria-hidden>
      <div>
        <div className="skeleton h-8 w-56" />
        <div className="skeleton mt-2 h-4 w-40" />
      </div>
      <div className="skeleton hidden h-9 w-80 sm:block" />
    </div>
  )
}
