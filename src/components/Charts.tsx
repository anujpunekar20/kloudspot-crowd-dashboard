'use client'

import {
  Area, AreaChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart,
  ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'

// Charts get plain, already-shaped data from server components; no fetching here.
export type OccupancyPoint = { hour: string; avg: number }
export type DemographicsPoint = { hour: string; male: number; female: number }

const SERIES_1 = 'var(--color-series-1)'
const SERIES_2 = 'var(--color-series-2)'
const axis = { stroke: 'var(--color-rule-strong)', tick: { fill: 'var(--color-ink-2)', fontSize: 12 }, tickLine: false }
const tooltipStyle = {
  contentStyle: { borderRadius: 6, border: '1px solid var(--color-rule)', fontSize: 13, padding: '6px 10px' },
  labelStyle: { color: 'var(--color-ink-2)', marginBottom: 2 },
  cursor: { stroke: 'var(--color-ink-3)', strokeDasharray: '3 3' },
}

/** Hourly average occupancy. `liveHour` ("14:00") draws the LIVE marker when viewing today. */
export function OccupancyChart({ data, liveHour, label }: { data: OccupancyPoint[]; liveHour?: string; label: string }) {
  return (
    <div role="img" aria-label={label} className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 20, right: 8, bottom: 0, left: -12 }}>
          <defs>
            <linearGradient id="occ-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={SERIES_1} stopOpacity={0.22} />
              <stop offset="100%" stopColor={SERIES_1} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--color-rule)" />
          <XAxis dataKey="hour" {...axis} interval="preserveStartEnd" minTickGap={24} />
          <YAxis {...axis} axisLine={false} allowDecimals={false} width={48} />
          <Tooltip {...tooltipStyle} formatter={(v) => [Math.round(Number(v)).toLocaleString(), 'Avg occupancy']} />
          <Area type="monotone" dataKey="avg" stroke={SERIES_1} strokeWidth={2} fill="url(#occ-fill)" />
          {liveHour && (
            <ReferenceLine
              x={liveHour}
              stroke="var(--color-danger)"
              strokeDasharray="4 3"
              label={{ value: 'LIVE', position: 'top', fill: 'var(--color-danger)', fontSize: 11, fontWeight: 600 }}
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Male/female share of the day. Two parts of a whole, directly labeled beside the ring. */
export function DemographicsDonut({ male, female }: { male: number; female: number }) {
  const total = male + female
  const pct = (n: number) => Math.round((n / total) * 100)
  const parts = [
    { name: 'Male', value: male, color: SERIES_1 },
    { name: 'Female', value: female, color: SERIES_2 },
  ]
  return (
    <div
      role="img"
      aria-label={`${pct(male)}% male, ${pct(female)}% female, of ${total.toLocaleString()} visitors`}
      className="flex items-center gap-6"
    >
      <div className="relative size-40 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={parts} dataKey="value" innerRadius="68%" outerRadius="100%" stroke="var(--color-surface)" strokeWidth={2} startAngle={90} endAngle={-270} isAnimationActive={false}>
              {parts.map((p) => <Cell key={p.name} fill={p.color} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-semibold">{total.toLocaleString()}</span>
          <span className="text-xs text-ink-2">visitors</span>
        </div>
      </div>
      <dl className="flex flex-col gap-3 text-sm">
        {parts.map((p) => (
          <div key={p.name} className="flex items-center gap-2.5">
            <span className="size-2.5 rounded-full" style={{ background: p.color }} aria-hidden />
            <dt className="w-14 text-ink-2">{p.name}</dt>
            <dd className="font-semibold">{pct(p.value)}%</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/** Male and female visitors per hour. Two series: legend above, no number on every point. */
export function DemographicsChart({ data, label }: { data: DemographicsPoint[]; label: string }) {
  return (
    <div>
      <ul className="mb-3 flex gap-5 text-sm text-ink-2" aria-hidden>
        <li className="flex items-center gap-2"><span className="h-0.5 w-4 rounded-full bg-series-1" /> Male</li>
        <li className="flex items-center gap-2"><span className="h-0.5 w-4 rounded-full bg-series-2" /> Female</li>
      </ul>
      <div role="img" aria-label={label} className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -12 }}>
            <CartesianGrid vertical={false} stroke="var(--color-rule)" />
            <XAxis dataKey="hour" {...axis} interval="preserveStartEnd" minTickGap={24} />
            <YAxis {...axis} axisLine={false} allowDecimals={false} width={48} />
            <Tooltip {...tooltipStyle} />
            <Line type="monotone" dataKey="male" name="Male" stroke={SERIES_1} strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="female" name="Female" stroke={SERIES_2} strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
