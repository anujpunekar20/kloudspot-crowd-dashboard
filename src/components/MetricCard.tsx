import type { ReactNode } from 'react'
import { ArrowDownIcon, ArrowUpIcon } from './Icons'

/** One column of the ruled metric strip: label, big tabular number, a line underneath. */
export function MetricCard({ label, value, footer, muted }: {
  label: ReactNode
  value: ReactNode
  footer?: ReactNode
  muted?: boolean
}) {
  return (
    <div className="flex min-h-36 flex-col gap-2 py-5 sm:px-6 sm:first:pl-0">
      <p className="text-sm font-medium text-ink-2">{label}</p>
      <p className={`text-4xl font-semibold tracking-tight sm:text-[2.75rem] ${muted ? 'text-ink-3' : ''}`}>{value}</p>
      {footer && <div className="mt-auto text-sm text-ink-2">{footer}</div>}
    </div>
  )
}

/** "12% more than previous day". null means there is nothing honest to compare against. */
export function ChangeIndicator({ percent }: { percent: number | null }) {
  if (percent === null) return <span className="text-ink-3">No data for previous day</span>
  if (percent === 0) return <span>Same as previous day</span>
  const up = percent > 0
  const Icon = up ? ArrowUpIcon : ArrowDownIcon
  return (
    <span className="inline-flex items-center gap-1">
      <Icon width={16} height={16} className={up ? 'text-accent' : 'text-ink-2'} />
      <span className="font-semibold text-ink">{Math.abs(percent)}%</span> {up ? 'more' : 'less'} than previous day
    </span>
  )
}

export function MetricSkeleton() {
  return (
    <div className="flex min-h-36 flex-col gap-3 py-5 sm:px-6 sm:first:pl-0" aria-hidden>
      <div className="skeleton h-4 w-28" />
      <div className="skeleton h-10 w-32" />
      <div className="skeleton mt-auto h-4 w-44" />
    </div>
  )
}
