'use client'

import { useActionState, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { loginAction, type LoginState } from './actions'

export function LoginForm() {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(loginAction, {})
  const [showPassword, setShowPassword] = useState(false)

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-sm font-medium">Email</label>
        <input
          id="email" name="email" type="email" autoComplete="email" required
          defaultValue={state.email}
          aria-invalid={!!state.error}
          aria-describedby={state.error ? 'login-error' : undefined}
          className="field"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-sm font-medium">Password</label>
        <div className="relative">
          <input
            id="password" name="password" type={showPassword ? 'text' : 'password'}
            autoComplete="current-password" required
            aria-invalid={!!state.error}
            aria-describedby={state.error ? 'login-error' : undefined}
            className="field pr-16"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-pressed={showPassword}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute inset-y-0 right-0 px-3 text-sm font-medium text-ink-2 hover:text-ink"
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>
      </div>

      {state.error && (
        <p id="login-error" role="alert" className="text-sm text-danger">{state.error}</p>
      )}

      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  )
}

/**
 * Separate from the form on purpose: reading the URL (useSearchParams) makes a component
 * client-only at build time. Keeping that here lets the form itself be in the prerendered HTML.
 */
export function ExpiredNotice() {
  const expired = useSearchParams().get('expired') === '1'
  if (!expired) return null
  return (
    <p className="mb-5 rounded-md bg-warn-soft px-3 py-2 text-sm text-warn" role="status">
      Your session expired. Sign in again.
    </p>
  )
}
