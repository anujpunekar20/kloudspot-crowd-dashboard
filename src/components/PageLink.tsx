'use client'

import Link, { useLinkStatus } from 'next/link'
import type { ComponentProps } from 'react'

/** A pagination link that stays highlighted while the page it leads to loads. */
export function PageLink({ className, children, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link {...props} className={`${className} has-[[data-pending]]:bg-accent-soft has-[[data-pending]]:text-accent-ink`}>
      {children}
      <PendingMark />
    </Link>
  )
}

// useLinkStatus only works inside the Link. `data-pending` also dims the table (entries/page.tsx).
function PendingMark() {
  const { pending } = useLinkStatus()
  return (
    <span role="status" className="sr-only" data-pending={pending || undefined}>
      {pending ? 'Loading page' : ''}
    </span>
  )
}
