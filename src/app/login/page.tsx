import { Suspense } from 'react'
import type { Metadata } from 'next'
import { LogoMark } from '@/components/Icons'
import { LoginForm } from './LoginForm'

export const metadata: Metadata = { title: 'Sign in · Crowd Management System' }

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* Brand panel: a timetable board rather than the Figma's office photo. */}
      <section className="hidden flex-col justify-between bg-ink p-12 text-paper lg:flex">
        <p className="flex items-center gap-2.5 text-sm font-semibold tracking-tight">
          <LogoMark className="text-[#5ec4b8]" /> Crowd Management System
        </p>
        <div>
          <h1 className="max-w-[16ch] text-5xl font-semibold leading-[1.05] tracking-[-0.03em] text-balance">
            How full is every site, right now?
          </h1>
          <dl className="mt-10 max-w-md divide-y divide-white/15 border-y border-white/15 text-sm">
            {[
              ['Live occupancy', 'pushed over a socket, no refresh'],
              ['Footfall and dwell', 'against the previous day'],
              ['Entry alerts', 'by zone and severity'],
            ].map(([term, desc]) => (
              <div key={term} className="flex justify-between gap-6 py-3">
                <dt className="font-medium">{term}</dt>
                <dd className="text-right text-white/65">{desc}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm">
          <p className="mb-10 flex items-center gap-2 text-sm font-semibold lg:hidden">
            <LogoMark className="text-accent" /> Crowd Management System
          </p>
          <h2 className="text-2xl font-semibold tracking-tight">Sign in</h2>
          <p className="mt-1.5 mb-8 text-sm text-ink-2">Use the account you were given for this dashboard.</p>
          {/* LoginForm reads ?expired=1 with useSearchParams, a per-request value, so it streams. */}
          <Suspense fallback={<div className="h-64" />}>
            <LoginForm />
          </Suspense>
        </div>
      </section>
    </main>
  )
}
