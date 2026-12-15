import { clearSession } from '@/lib/session'

// A native form POST, not a server action, so the browser loads a new page. Next keeps visited pages
// hidden in the DOM (cacheComponents), and a client-side logout would leave visitor names there.
// Under /api so proxy.ts skips it: logging out still works after the cookie has expired.
export async function POST() {
  await clearSession()
  // 303, not redirect() (307 here): the browser must follow with a GET.
  return new Response(null, { status: 303, headers: { Location: '/login' } })
}
