'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useTransition, type ReactNode } from 'react'
import { useFormStatus } from 'react-dom'

/** A widget whose API call failed. Only this widget shows it; the rest of the page renders. */
export function WidgetError({ what, inStrip }: { what: string; inStrip?: boolean }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  return (
    <div role="alert" className={`flex h-full min-h-36 flex-col items-start justify-center gap-3 py-5 ${inStrip ? 'sm:px-6' : ''}`}>
      <p className="text-sm text-ink-2">Couldn’t load {what}. The analytics server didn’t respond as expected.</p>
      <button
        type="button"
        className="btn-quiet"
        disabled={pending}
        onClick={() => startTransition(() => router.refresh())}
      >
        {pending ? 'Retrying…' : 'Retry'}
      </button>
    </div>
  )
}

/** A day with no recorded visits. Offers a jump to a day with data when DEMO_DATE is set. */
export function EmptyState({ demoHref }: { demoHref?: string }) {
  return (
    <div className="flex h-full min-h-48 flex-col items-center justify-center gap-2 text-center">
      <p className="font-medium">No visits recorded for this day</p>
      <p className="max-w-xs text-sm text-ink-2">Pick another date, or jump to the most recent day with data.</p>
      {demoHref && (
        <Link href={demoHref} className="mt-2 text-sm font-semibold text-accent underline underline-offset-4 hover:text-accent-ink">
          Jump to latest data
        </Link>
      )}
    </div>
  )
}

/** A form's submit button. Disabled while its server action runs, so it can't be sent twice. */
export function SubmitButton({ className, pendingChildren, children }: {
  className: string
  pendingChildren: ReactNode
  children: ReactNode
}) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? pendingChildren : children}
    </button>
  )
}
