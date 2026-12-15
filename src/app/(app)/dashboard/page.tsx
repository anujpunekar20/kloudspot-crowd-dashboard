import { Suspense, type ReactNode } from 'react'
import type { Metadata } from 'next'
import { unstable_rethrow } from 'next/navigation'
import { DemographicsChart, DemographicsDonut, OccupancyChart } from '@/components/Charts'
import { LiveOccupancyCard } from '@/components/Live'
import { ChangeIndicator, MetricCard, MetricSkeleton } from '@/components/MetricCard'
import { EmptyState, WidgetError } from '@/components/States'
import { getDemographics, getDwell, getFootfall, getOccupancy, getSites, type DemographicsBucket } from '@/lib/kloudspot'
import { formatDwell, percentChange, timeOf } from '@/lib/format'
import { hourIn, previousDay, siteDayRange, todayIn, type DayRange } from '@/lib/time'
import { parseView, viewHref } from '@/lib/view'

export const metadata: Metadata = { title: 'Overview · Crowd Management System' }

type Ctx = { siteId: string; range: DayRange; prev: DayRange; isToday: boolean; dateLabel: string; demoHref?: string }

export default function DashboardPage({ searchParams }: PageProps<'/dashboard'>) {
  // searchParams and the cookie are per-request, so everything below streams in behind Suspense.
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  )
}

async function Dashboard({ searchParams }: { searchParams: PageProps<'/dashboard'>['searchParams'] }) {
  const [params, sites] = await Promise.all([searchParams, getSites()])
  const { site, date } = parseView(params, sites)
  const tz = site.timezone
  const isToday = date === todayIn(tz)
  const demo = process.env.DEMO_DATE
  const ctx: Ctx = {
    siteId: site.siteId,
    range: siteDayRange(date, tz),
    prev: siteDayRange(previousDay(date), tz),
    isToday,
    dateLabel: new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
      .format(Date.parse(`${date}T00:00:00Z`)),
    demoHref: demo && demo !== date ? viewHref('/dashboard', { siteId: site.siteId, date: demo }) : undefined,
  }
  const liveHour = isToday ? hourIn(tz) : undefined
  // key: a new site or date remounts the boundaries, so skeletons show instead of stale numbers.
  const key = `${site.siteId}:${date}`

  return (
    <div className="flex flex-col gap-10">
      <section aria-label="Key metrics" className="grid border-y border-rule sm:grid-cols-3 sm:divide-x sm:divide-rule max-sm:divide-y max-sm:divide-rule">
        <LiveOccupancyCard siteId={site.siteId} />
        <Suspense key={`f-${key}`} fallback={<MetricSkeleton />}><FootfallMetric {...ctx} /></Suspense>
        <Suspense key={`d-${key}`} fallback={<MetricSkeleton />}><DwellMetric {...ctx} /></Suspense>
      </section>

      <Panel title="Occupancy" note={`Average people inside, per hour · ${ctx.dateLabel}`}>
        <Suspense key={`o-${key}`} fallback={<ChartSkeleton className="h-72" />}>
          <OccupancyWidget {...ctx} liveHour={liveHour} />
        </Suspense>
      </Panel>

      <Suspense key={`g-${key}`} fallback={<DemographicsSkeleton />}>
        <DemographicsWidget {...ctx} />
      </Suspense>
    </div>
  )
}

// ---------- Widgets: each fetches its own data, catches its own errors ----------

/**
 * Await a fetch, turning failure into null so the widget can show its own error.
 * Rendering stays outside the try: React can't catch render errors there anyway.
 * unstable_rethrow lets Next's own control-flow errors through, e.g. redirect('/session-expired').
 */
async function attempt<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p
  } catch (e) {
    unstable_rethrow(e)
    return null
  }
}

async function FootfallMetric({ siteId, range, prev, isToday, dateLabel }: Ctx) {
  const r = await attempt(Promise.all([getFootfall(siteId, range), getFootfall(siteId, prev)]))
  if (!r) return <WidgetError what="footfall" inStrip />
  const [now, before] = r
  return (
    <MetricCard
      label={isToday ? "Today's footfall" : `Footfall · ${dateLabel}`}
      value={now.toLocaleString()}
      footer={<ChangeIndicator percent={percentChange(now, before)} />}
    />
  )
}

async function DwellMetric({ siteId, range, prev, isToday, dateLabel }: Ctx) {
  const r = await attempt(Promise.all([getDwell(siteId, range), getDwell(siteId, prev)]))
  if (!r) return <WidgetError what="dwell time" inStrip />
  const [now, before] = r
  return (
    <MetricCard
      label={isToday ? 'Avg dwell time today' : `Avg dwell time · ${dateLabel}`}
      value={formatDwell(now)}
      footer={<ChangeIndicator percent={percentChange(now, before)} />}
    />
  )
}

async function OccupancyWidget({ siteId, range, demoHref, liveHour }: Ctx & { liveHour?: string }) {
  const buckets = await attempt(getOccupancy(siteId, range))
  if (!buckets) return <WidgetError what="occupancy" />
  if (buckets.every((b) => b.avg === 0)) return <EmptyState demoHref={demoHref} />
  const data = buckets.map((b) => ({ hour: timeOf(b.local), avg: Math.round(b.avg) }))
  const peak = data.reduce((a, b) => (b.avg > a.avg ? b : a))
  return (
    <OccupancyChart
      data={data}
      liveHour={liveHour}
      label={`Occupancy by hour. Peak of ${peak.avg.toLocaleString()} people at ${peak.hour}.`}
    />
  )
}

async function DemographicsWidget({ siteId, range, demoHref, dateLabel }: Ctx) {
  const buckets = await attempt(getDemographics(siteId, range))
  return (
    <Panel title="Demographics" note={`Average people inside by gender, per hour · ${dateLabel}`}>
      {buckets ? <Demographics buckets={buckets} demoHref={demoHref} /> : <WidgetError what="demographics" />}
    </Panel>
  )
}

function Demographics({ buckets, demoHref }: { buckets: DemographicsBucket[]; demoHref?: string }) {
  // Each bucket is that hour's average occupancy split by gender, not a visitor count. The sums are
  // only good for the day's male/female share; never show them as a number of people.
  const male = buckets.reduce((s, b) => s + b.male, 0)
  const female = buckets.reduce((s, b) => s + b.female, 0)
  if (male + female === 0) return <EmptyState demoHref={demoHref} />
  const data = buckets.map((b) => ({ hour: timeOf(b.local), male: Math.round(b.male), female: Math.round(b.female) }))
  const busiest = data.reduce((a, b) => (b.male + b.female > a.male + a.female ? b : a))
  return (
    <div className="grid gap-10 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center">
      <DemographicsDonut male={male} female={female} />
      <DemographicsChart
        data={data}
        label={`Average men and women inside, per hour. Busiest hour ${busiest.hour} with ${busiest.male} male and ${busiest.female} female.`}
      />
    </div>
  )
}

// ---------- Layout pieces and skeletons ----------

function Panel({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section className="border-t border-rule pt-5">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <p className="text-sm text-ink-2">{note}</p>
      </div>
      {children}
    </section>
  )
}

function ChartSkeleton({ className }: { className: string }) {
  return <div className={`skeleton w-full ${className}`} aria-hidden />
}

function DemographicsSkeleton() {
  return (
    <section className="border-t border-rule pt-5" aria-hidden>
      <div className="skeleton mb-5 h-6 w-40" />
      <div className="grid gap-10 lg:grid-cols-[10rem_minmax(0,1fr)]">
        <div className="skeleton size-40 rounded-full" />
        <ChartSkeleton className="h-56" />
      </div>
    </section>
  )
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-10" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid border-y border-rule sm:grid-cols-3 sm:divide-x sm:divide-rule">
        <MetricSkeleton /><MetricSkeleton /><MetricSkeleton />
      </div>
      <ChartSkeleton className="h-80" />
      <DemographicsSkeleton />
    </div>
  )
}
