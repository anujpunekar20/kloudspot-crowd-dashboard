import { getToken } from '@/lib/session'

// The one place the JWT leaves the server: Socket.IO needs it in its handshake, and the browser
// can't read the httpOnly cookie. Same-origin only (the cookie is SameSite=lax), never cached.
// Residual risk, documented in the README: script running on our origin (XSS) could call this too.
export async function GET() {
  const token = await getToken()
  if (!token) return Response.json({ error: 'Not signed in' }, { status: 401, headers: { 'Cache-Control': 'no-store' } })
  return Response.json({ token }, { headers: { 'Cache-Control': 'no-store' } })
}
