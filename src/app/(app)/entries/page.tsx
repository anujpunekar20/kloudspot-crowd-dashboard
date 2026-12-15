import { Suspense } from 'react'
import type { Metadata } from 'next'
import { redirect, unstable_rethrow } from 'next/navigation'
import { EntriesTable, Pagination } from '@/components/EntriesTable'
import { EmptyState, WidgetError } from '@/components/States'
import { formatDate } from '@/lib/format'
import { getEntries, getSites, type EntriesPage, type Site } from '@/lib/kloudspot'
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
  // key: a new site or date remounts the boundary, so the skeleton replaces another site's rows.
  // The page number is left out on purpose: paging keeps the current rows, dimmed, until the next arrive.
  return (
    <Suspense key={`${site.siteId}:${date}`} fallback={<TableSkeleton />}>
      <EntriesResult site={site} date={date} page={page} />
    </Suspense>
  )
}

async function EntriesResult({ site, date, page }: { site: Site; date: string; page: number }) {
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

  return (
    <>
      <p className="-mt-4 text-sm text-ink-2">
        {data.totalRecords.toLocaleString()} visits · {formatDate(date)}
        {data.totalPages > 1 && <> · page {page} of {data.totalPages.toLocaleString()}</>}
      </p>
      {data.records.length === 0 ? (
        <EmptyState demoHref={demo && demo !== date ? viewHref('/entries', { siteId: site.siteId, date: demo }) : undefined} />
      ) : (
        // While a page link is pending (see PageLink), the rows it will replace are dimmed.
        <div className="group/entries flex flex-col gap-6">
          <div className="transition-opacity group-has-[[data-pending]]/entries:opacity-50">
            <EntriesTable records={data.records} timeZone={site.timezone} />
          </div>
          <Pagination page={page} totalPages={data.totalPages} hrefFor={href} />
        </div>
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
