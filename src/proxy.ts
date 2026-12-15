import { NextResponse, type NextRequest } from 'next/server'

// Route guard. Only checks that the cookie EXISTS; Kloudspot decides if it's valid
// (an expired token gets a 403, which goes through /session-expired).
export function proxy(request: NextRequest) {
  const signedIn = request.cookies.has('session')
  const { pathname } = request.nextUrl

  if (!signedIn && pathname !== '/login') {
    return NextResponse.redirect(new URL('/login', request.url))
  }
  // '/' has no page of its own. Redirecting here, not in a page, means nothing has to render first.
  if (signedIn && (pathname === '/login' || pathname === '/')) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }
  return NextResponse.next()
}

export const config = {
  // Everything except API routes, /session-expired, Next internals and files with an extension.
  matcher: ['/((?!api|session-expired|_next/static|_next/image|.*\\..*).*)'],
}
