import { redirect } from 'next/navigation'
import { clearSession } from '@/lib/session'

// Any Kloudspot 401 or 403 lands here. A route handler (not a page) because only handlers and
// actions may delete cookies. Clearing first means /login won't bounce us back: no loop.
export async function GET() {
  await clearSession()
  redirect('/login?expired=1')
}
