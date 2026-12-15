# Crowd Management System

This dashboard shows how busy a venue is right now and how today compares with yesterday. It has live occupancy, footfall, dwell time, hourly charts, a log of who came in and out, and real-time alerts. I built it for Kloudspot's Frontend Software Engineer take-home, against their staging API.

**Live demo:** https://kloudspot-crowd-dashboard-theta.vercel.app

![Overview page: live occupancy, footfall, dwell time, hourly occupancy and demographics for Dubai Mall](.github/dashboard.jpg)

> **Seeing real data:** staging only has data for days when Kloudspot's event simulator ran. Other dates return zeros. The simulator is running as of 15 December 2026, so the default view (today) shows data and live events. If you land on an empty day, use the "Jump to latest data" link.

## Features

- You sign in with an email and password. Errors show inline, the password field has a show/hide toggle, and if your session expires you go back to the sign-in page with a message saying so.
- You pick a site and a date in the header. Every view has its own URL (`/dashboard?site=…&date=…`), so reloading, going back and sharing a link all work.
- Live occupancy comes over Socket.IO. The card tells you whether it's connecting, waiting for data, live or reconnecting.
- Footfall and average dwell time are compared with the previous day ("12% more than previous day").
- Occupancy is an hourly area chart. For today, the line stops at a LIVE marker on the current hour.
- Demographics shows the male/female share of people inside as a donut, with the hourly averages next to it as a line chart.
- Crowd entries lists name, gender, zone, entry, exit and dwell time, with `--` for anyone still inside. The API does the pagination.
- The alerts drawer lists entries and exits with their severity, newest first, and the bell shows an unread count. The socket sends alerts for every site. The app groups them by `siteId` and shows the latest 50 for the site selected in the header.
- Each widget loads and fails on its own. If one API call is slow or broken, only that widget shows a retry button.
- A "day" is always the site's own calendar day. "20 Oct" at SFO runs from midnight to midnight in Los Angeles, and the 23- and 25-hour daylight-saving days are handled. The header shows the site's local time.
- The layout works from 1440 px down to phones, and you can use all of it from the keyboard.

## Run it locally

Requires Node 22.

```bash
npm install
cp .env.example .env.local
npm run dev            # http://localhost:3100
```

| Variable | Where it's used | Value |
|---|---|---|
| `KLOUDSPOT_API_URL` | server only | `https://hiring-dev.internal.kloudspot.com` |
| `NEXT_PUBLIC_SOCKET_URL` | browser (inlined at build time) | same host, or `http://localhost:4001` for the mock |
| `DEMO_DATE` | optional | a date with data, e.g. `2026-12-15`; powers "Jump to latest data" |

### Real-time without the simulator

Staging only sends live events while Kloudspot's simulator is running. When it's off, you can use the small mock Socket.IO server in this repo. Like the real one, it rejects connections without a token. It sends occupancy every 2 seconds and alerts at random, in the same payload shapes as staging.

```bash
npm run mock:socket -- <siteId>      # defaults to Dubai Mall
NEXT_PUBLIC_SOCKET_URL=http://localhost:4001 npm run dev
```

### Tests

```bash
npm test               # Vitest: time ranges and DST, formatting, URL parsing, the sign-in rate limit, pagination, socket payloads, live-card states
npm run lint
npm run build
```

## Architecture

```
Browser ──(httpOnly cookie)──▶ Next.js server (Server Components, server actions, proxy.ts) ──(Bearer JWT)──▶ Kloudspot REST
Browser ──GET /api/socket-token──▶ Next.js ──{ token }──▶ Browser (kept in memory only)
Browser ══ io(url, { auth: { token } }) ══▶ Kloudspot Socket.IO (live occupancy, alerts)
```

The browser never calls Kloudspot's REST API. Server Components and server actions read the session cookie, call Kloudspot with the JWT, and send back rendered data. This is the backend-for-frontend pattern.

Each dashboard widget is an async Server Component inside its own `<Suspense>`. The four analytics calls (plus the previous-day comparisons) run in parallel, and each widget appears as soon as its data arrives.

The URL holds the current view. `parseView` reads `?site=&date=&page=` and never throws, so an unknown or hand-edited value falls back to a default.

There is one socket for the whole signed-in app. `RealtimeProvider` sits in the shared layout, so the connection and the alerts list survive moving between pages. Incoming payloads go through normalizers that ignore anything they can't read.

The server keeps a past day's analytics in memory, starting two hours after that day ends. Today's numbers are always fetched fresh.

```
src/
  proxy.ts                 route guard (redirects without a session cookie)
  lib/                     time.ts (site-timezone day ranges), format.ts, view.ts, pages.ts,
                           session.ts (cookie), rate-limit.ts (sign-in), kloudspot.ts (server-only API client)
  realtime/                events.ts (payload normalizers), card-state.ts, RealtimeProvider.tsx
  app/login, app/(app)/dashboard, app/(app)/entries, app/api/socket-token, app/api/logout, app/session-expired
  components/              charts, metric strip, entries table, live card, alerts drawer
scripts/mock-socket.mjs    dev-only Socket.IO stand-in
```

## Security model

- The JWT is stored in an httpOnly, SameSite=Lax cookie (also `Secure` in production) that expires when the token does, after 1 hour. Page JavaScript can't read the cookie, so an XSS bug can't copy the token out of storage.
- All REST calls happen on the server. Tokens, cookies and request headers are never logged or put in a URL.
- If a token is expired or invalid (Kloudspot returns 403), the app clears the cookie and sends you back to sign in, without a redirect loop.
- Logging out clears the cookie and loads a new page, so nothing from the old session stays in the browser tab.
- Sign-in is rate limited: after 10 failed attempts from one IP address, it's blocked for the rest of a 15-minute window. Successful sign-ins and server outages don't count.
- Response headers stop other sites from framing the app (`frame-ancestors 'none'`), stop browsers guessing content types (`nosniff`) and keep our URLs out of other sites' `Referer` headers.

### What is still exposed

Socket.IO needs the JWT in its handshake, and the browser can't read the httpOnly cookie. So `/api/socket-token` hands the token to the page, which keeps it only in a local variable. A script running on our own origin could call that endpoint too. Other origins can't, and the token only lasts an hour.

In production I'd close this by relaying the socket through our own server. The server would hold the Kloudspot connection using the cookie and forward events to the browser, so the JWT would never reach client code. Vercel Functions support WebSockets now, so this could run on the same host. For the take-home I kept the direct client connection that the brief describes.

Three smaller gaps:

- Logging out deletes the cookie, but the token itself stays valid until it expires, up to an hour. Kloudspot's API has no endpoint to revoke one.
- The sign-in limit is counted in server memory, so each server instance keeps its own count and a redeploy resets it. It slows down guessing from one address but not an attack spread over many. In production I'd use a firewall rule or a shared store like Redis.
- There is no script policy (CSP `script-src`) yet. A strict one needs a nonce per request, which would stop the sign-in page from being prerendered.

## Known limitations

- Kloudspot doesn't document its socket events. I captured `live_occupancy` and `alert` payloads from staging on 15 December 2026, and the types in `src/realtime/events.ts` and the test fixtures come from those. If a shape changes, the app ignores the event instead of crashing. In development, `socket.onAny` logs every event, so you'd see the change there.
- Staging analytics can be slow. While I was building this, calls took anywhere between 4 and 40+ seconds and sometimes never answered. On 15 December whole pages loaded in 1 to 3 seconds. Each widget waits up to 45 seconds before offering a retry, and past days are cached after their first load.
- `entryLocal` and `exitLocal` in the entry records are UTC, despite the names. I checked them against `entryUtc` at all five sites. The table formats `entryUtc` and `exitUtc` in the site's timezone instead. The `local` field in the chart buckets is correct.
- The API rejects the example site ID in Swagger (`SITE-AE-DXB-001`). Real site IDs are UUIDs from `GET /api/sites`, which the app loads.
- Entry records include a `gender` field that isn't in Swagger. The table uses it.
- An invalid or expired token returns 403, not 401. `/api/health` is labelled a public health check but also needs a token.

## Left out on purpose

- The English/Arabic toggle from the Figma. Right-to-left layout touches every component and isn't in the written brief, so I spent the time on loading and error states, timezones and the real-time path.
- The admin endpoints (`/api/user/create`, `/api/sim/*`). The test accounts aren't allowed to use them.
