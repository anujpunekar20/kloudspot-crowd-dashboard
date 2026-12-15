import type { EntryRecord } from '@/lib/kloudspot'
import { formatDuration } from '@/lib/format'
import { pageWindow } from '@/lib/pages'
import { timeIn } from '@/lib/time'
import { ChevronLeftIcon, ChevronRightIcon } from './Icons'
import { PageLink } from './PageLink'

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('')

/** Timetable-style rows: hairline rules, times on the site's clock, '--' while someone is still inside. */
export function EntriesTable({ records, timeZone }: { records: EntryRecord[]; timeZone: string }) {
  return (
    // relative: keeps the absolutely positioned sr-only text inside this scroller, not widening the page on phones.
    <div className="relative -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-rule-strong text-ink-2">
            <th scope="col" className="py-3 pr-4 font-medium">Name</th>
            <th scope="col" className="py-3 pr-4 font-medium">Gender</th>
            <th scope="col" className="py-3 pr-4 font-medium">Zone</th>
            <th scope="col" className="py-3 pr-4 text-right font-medium">Entry</th>
            <th scope="col" className="py-3 pr-4 text-right font-medium">Exit</th>
            <th scope="col" className="py-3 text-right font-medium">Dwell</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-rule">
          {records.map((r) => (
            <tr key={`${r.personId}-${r.entryUtc}`} className="transition-colors hover:bg-surface">
              <td className="py-3 pr-4">
                <span className="flex items-center gap-3">
                  <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-xs font-semibold text-accent-ink">
                    {initials(r.personName)}
                  </span>
                  <span className="font-medium">{r.personName}</span>
                </span>
              </td>
              <td className="py-3 pr-4 capitalize text-ink-2">{r.gender}</td>
              <td className="py-3 pr-4 text-ink-2">{r.zoneName.replace(/\s+(HIGH|MEDIUM|LOW)\s+Zone$/i, (_, l: string) => ` · ${l.toLowerCase()}`)}</td>
              <td className="py-3 pr-4 text-right">{timeIn(r.entryUtc, timeZone)}</td>
              <td className={`py-3 pr-4 text-right ${r.exitUtc === null ? 'text-ink-3' : ''}`}>{timeIn(r.exitUtc, timeZone)}</td>
              <td className={`py-3 text-right ${r.dwellMinutes == null ? 'text-ink-3' : ''}`}>
                {formatDuration(r.dwellMinutes)}
                {r.dwellMinutes == null && <span className="sr-only"> (still inside)</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Links, not buttons: every page is a URL you can reload, share or open in a new tab. */
export function Pagination({ page, totalPages, hrefFor }: {
  page: number
  totalPages: number
  hrefFor: (p: number) => string
}) {
  if (totalPages <= 1) return null
  const edge = 'grid size-9 place-items-center rounded-md text-ink-2 transition-colors hover:bg-surface hover:text-ink'
  const disabled = 'grid size-9 place-items-center rounded-md text-rule-strong'
  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-1">
      {page > 1
        ? <PageLink href={hrefFor(page - 1)} className={edge} aria-label="Previous page"><ChevronLeftIcon /></PageLink>
        : <span className={disabled} aria-hidden><ChevronLeftIcon /></span>}
      <ol className="flex items-center gap-1">
        {pageWindow(page, totalPages).map((p, i) =>
          p === 'gap' ? (
            <li key={`gap-${i}`} aria-hidden className="w-6 text-center text-ink-3">…</li>
          ) : (
            <li key={p}>
              <PageLink
                href={hrefFor(p)}
                aria-current={p === page ? 'page' : undefined}
                aria-label={`Page ${p}`}
                className={`grid h-9 min-w-9 place-items-center rounded-md px-2 text-sm transition-colors ${
                  p === page ? 'bg-ink font-semibold text-paper' : 'text-ink-2 hover:bg-surface hover:text-ink'
                }`}
              >
                {p}
              </PageLink>
            </li>
          ),
        )}
      </ol>
      {page < totalPages
        ? <PageLink href={hrefFor(page + 1)} className={edge} aria-label="Next page"><ChevronRightIcon /></PageLink>
        : <span className={disabled} aria-hidden><ChevronRightIcon /></span>}
    </nav>
  )
}
