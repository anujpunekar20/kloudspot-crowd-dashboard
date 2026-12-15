'use client'

import { logoutAction } from '@/app/(app)/actions'
import { SubmitButton } from '@/components/States'

/**
 * Last-resort boundary for anything the per-widget error states don't catch: the site list
 * failing to load, or a response shaped differently from what we expect. Sits at the root so it
 * also covers the (app) layout's header. In production, server error details are hidden from the
 * client by Next; only a digest reaches here, so nothing sensitive can be shown.
 */
export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-start justify-center gap-4 px-6">
      <h1 className="text-xl font-semibold tracking-tight">Couldn’t load this page</h1>
      <p className="text-sm text-ink-2">
        The analytics server didn’t respond as expected. This is usually temporary.
      </p>
      <div className="flex gap-3">
        <button type="button" className="btn-quiet" onClick={() => retry()}>
          Try again
        </button>
        {/* This boundary replaces the app shell (and its Log out), and proxy.ts bounces /login
            while the cookie exists, so without this a persistent failure has no way out. */}
        <form action={logoutAction}>
          <SubmitButton className="btn-quiet" pendingChildren="Logging out…">Log out</SubmitButton>
        </form>
      </div>
    </main>
  )
}
