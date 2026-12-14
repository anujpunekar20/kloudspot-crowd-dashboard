import { Suspense } from 'react'
import type { Metadata } from 'next'
import { redirect, unstable_rethrow } from 'next/navigation'
import { EntriesTable, Pagination } from '@/components/EntriesTable'
import { EmptyState, WidgetError } from '@/components/States'
import { getEntries, getSites, type EntriesPage } from '@/lib/kloudspot'
import { siteDayRange } from '@/lib/time'
import { parseView, viewHref } from '@/lib/view'

export const metadata: Metadata = { title: 'Crowd Entries · Crowd Management System' }

const PAGE_SIZE = 10

export default function EntriesRoute({ searchParams }: PageProps<'/entries'>) {
  // The heading is static, so it shows immediately and survives an API failure.
  return (
    <section aria-labelledby="entries-title" className="flex flex-col gap-6">
      <h2 id="entries-title" className="text-lg font-semibold tracking-tight">Crowd entries</h2>
      <Suspense fallback={<TableSkeleton />}>
        <Entries searchParams={searchParams} />
      </Suspense>
    </section>
  )
}

async function Entries({ searchParams }: { searchParams: PageProps<'/entries'>['searchParams'] }) {
  const [params, sites] = await Promise.all([searchParams, getSites()])
  const { site, date, page } = parseView(params, sites)
  const href = (p: number) => viewHref('/entries', { siteId: site.siteId, date, page: p })

  // Only one page of rows ever crosses the network: the API paginates, we never fetch all 7,000+.
  let data: EntriesPage | null = null
  try {
    data = await getEntries(site.siteId, siteDayRange(date, site.timezone), page, PAGE_SIZE)
  } catch (e) {
    unstable_rethrow(e)
  }
  if (!data) return <WidgetError what="entries" />
  // A stale or hand-edited ?page beyond the end goes to the last real page.
  if (data.totalPages > 0 && page > data.totalPages) redirect(href(data.totalPages))

  const demo = process.env.DEMO_DATE
  const dateLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(Date.parse(`${date}T00:00:00Z`))

  return (
    <>
      <p className="-mt-4 text-sm text-ink-2">
        {data.totalRecords.toLocaleString()} visits · {dateLabel}
        {data.totalPages > 1 && <> · page {page} of {data.totalPages.toLocaleString()}</>}
      </p>
      {data.records.length === 0 ? (
        <EmptyState demoHref={demo && demo !== date ? viewHref('/entries', { siteId: site.siteId, date: demo }) : undefined} />
      ) : (
        <>
          <EntriesTable records={data.records} />
          <Pagination page={page} totalPages={data.totalPages} hrefFor={href} />
        </>
      )}
    </>
  )
}

function TableSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading entries">
      <div className="skeleton -mt-4 h-4 w-48" />
      <div className="divide-y divide-rule border-t border-rule-strong">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 py-3">
            <div className="skeleton size-8 rounded-full" />
            <div className="skeleton h-4 w-40" />
            <div className="skeleton ml-auto h-4 w-24" />
          </div>
        ))}
      </div>
    </div>
  )
}
