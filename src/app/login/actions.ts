'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { login } from '@/lib/kloudspot'
import { refundAttempt, takeAttempt } from '@/lib/rate-limit'
import { setSession } from '@/lib/session'

export type LoginState = { error?: string; email?: string }

export async function loginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get('email') ?? '').trim()
  const password = String(form.get('password') ?? '')
  if (!email || !password) return { error: 'Enter your email and password', email }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Enter a valid email address', email }

  // Vercel overwrites x-forwarded-for with the real client IP. Behind any other host, check that its proxy does too.
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
  if (!takeAttempt(ip)) return { error: 'Too many failed attempts. Try again in 15 minutes.', email }

  let token: string | null
  try {
    token = await login(email, password)
  } catch {
    refundAttempt(ip) // an outage isn't a wrong password
    return { error: "Couldn't reach the server. Try again.", email }
  }
  if (!token) return { error: 'Invalid email or password', email }

  refundAttempt(ip)
  await setSession(token)
  // Outside the try: redirect() works by throwing, and a catch would swallow it.
  redirect('/dashboard')
}
