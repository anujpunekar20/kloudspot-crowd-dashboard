'use server'

import { redirect } from 'next/navigation'
import { login } from '@/lib/kloudspot'
import { setSession } from '@/lib/session'

export type LoginState = { error?: string; email?: string }

export async function loginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get('email') ?? '').trim()
  const password = String(form.get('password') ?? '')
  if (!email || !password) return { error: 'Enter your email and password', email }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Enter a valid email address', email }

  let token: string | null
  try {
    token = await login(email, password)
  } catch {
    return { error: "Couldn't reach the server. Try again.", email }
  }
  if (!token) return { error: 'Invalid email or password', email }

  await setSession(token)
  // Outside the try: redirect() works by throwing, and a catch would swallow it.
  redirect('/dashboard')
}
