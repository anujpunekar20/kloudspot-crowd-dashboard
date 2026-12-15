'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { logoutAction } from '@/app/(app)/actions'
import { EntriesIcon, LogoMark, LogoutIcon, OverviewIcon } from './Icons'
import { SubmitButton } from './States'

const NAV = [
  { href: '/dashboard', label: 'Overview', short: 'Overview', Icon: OverviewIcon },
  { href: '/entries', label: 'Crowd Entries', short: 'Entries', Icon: EntriesIcon },
]

/** Left rail on desktop, a compact top bar on small screens. Links keep site and date. */
export function Sidebar() {
  const pathname = usePathname()
  const params = useSearchParams()
  const keep = new URLSearchParams()
  for (const k of ['site', 'date']) {
    const v = params.get(k)
    if (v) keep.set(k, v)
  }
  const q = keep.size ? `?${keep}` : ''

  return (
    <nav
      aria-label="Main"
      className="flex items-center gap-1 border-b border-rule bg-surface px-4 py-2
        md:sticky md:top-0 md:h-dvh md:w-56 md:flex-col md:items-stretch md:gap-0 md:border-r md:border-b-0 md:px-3 md:py-5"
    >
      <Link href={`/dashboard${q}`} className="mr-auto flex items-center gap-2 px-2 text-sm font-semibold md:mr-0 md:mb-8">
        <LogoMark className="text-accent" />
        <span className="hidden sm:inline">Crowd Management</span>
      </Link>

      <ul className="flex gap-1 md:flex-col">
        {NAV.map(({ href, label, short, Icon }) => {
          const active = pathname.startsWith(href)
          return (
            <li key={href}>
              <Link
                href={`${href}${q}`}
                aria-current={active ? 'page' : undefined}
                className={`flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors ${
                  active ? 'bg-accent-soft font-semibold text-accent-ink' : 'text-ink-2 hover:bg-paper hover:text-ink'
                }`}
              >
                <Icon />
                <span className="hidden sm:inline">{label}</span>
                <span className="sm:hidden">{short}</span>
              </Link>
            </li>
          )
        })}
      </ul>

      <form action={logoutAction} className="md:mt-auto">
        <SubmitButton
          className="flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-sm text-ink-2 transition-colors hover:bg-paper hover:text-ink disabled:opacity-60"
          pendingChildren={<LogoutLabel text="Logging out…" />}
        >
          <LogoutLabel text="Log out" />
        </SubmitButton>
      </form>
    </nav>
  )
}

/** Icon only on phones, where the text is for screen readers. */
function LogoutLabel({ text }: { text: string }) {
  return (
    <>
      <LogoutIcon />
      <span className="sr-only sm:not-sr-only">{text}</span>
    </>
  )
}
