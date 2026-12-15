# Crowd Management System

A dashboard for watching how busy a venue is: live occupancy, footfall and dwell time against the previous day, hourly occupancy and demographics, a paginated log of entries and exits, and real-time alerts. Built for Kloudspot's Frontend Software Engineer take-home, against their staging API.

**Live demo:** https://kloudspot-crowd-dashboard-theta.vercel.app

![Overview page: live occupancy, footfall, dwell time, hourly occupancy and demographics for Dubai Mall](.github/dashboard.jpg)

> **Seeing real data:** staging has data only for days when Kloudspot's event simulator ran; other dates return zeros. As of 15 December 2026 it is running, so **today** (the default view) has data and live events. On an empty day, use the "Jump to latest data" link.

## Features

- Sign in with an email and password. Errors appear inline, the password field has a show/hide toggle, and an expired session sends you back to sign in with a message.
- A site selector and a date picker. Every view is a URL (`/dashboard?site=…&date=…`), so reloads, the back button and shared links all keep it.
- **Live occupancy** pushed over Socket.IO, with distinct connecting, waiting, live and reconnecting states.
- **Footfall** and **average dwell time**, each with "x% more/less than previous day".
- **Occupancy** by hour (area chart). When viewing today, the line stops at a LIVE marker on the current hour.
- **Demographics**: the male/female share of people inside as a donut, and the hourly averages as a line chart.
- **Crowd entries**: name, gender, zone, entry, exit and dwell time (`--` while someone is still inside), paginated by the API.
- **Alerts drawer**: entry and exit alerts with severity, newest first, and an unread badge on the bell. The socket delivers alerts for every site; the app groups them by `siteId` and shows the latest 50 for the site selected in the header.
- **Every widget loads and fails on its own.** A slow or failing API call shows a retry in that widget only; the rest of the page keeps working.
- **Every "day" is the site's own calendar day.** "20 Oct" at SFO means midnight to midnight in Los Angeles, including 23- and 25-hour daylight-saving days. The header shows the site's local time.
- The layout is responsive from 1440 px down to phones, and works fully by keyboard.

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

Live events arrive from staging only while Kloudspot's simulator is running. For when it's stopped, a small mock Socket.IO server with the same contract (it rejects connections without a token, then emits occupancy and alerts in the real payload shapes every 2 seconds) shows the live UI working:

```bash
npm run mock:socket -- <siteId>      # defaults to Dubai Mall
NEXT_PUBLIC_SOCKET_URL=http://localhost:4001 npm run dev
```

### Tests

```bash
npm test               # Vitest: time ranges and DST, formatting, URL parsing, pagination, socket payloads, live-card states
npm run lint
npm run build
```

## Architecture

```
Browser ──(httpOnly cookie)──▶ Next.js server (Server Components, server actions, proxy.ts) ──(Bearer JWT)──▶ Kloudspot REST
Browser ──GET /api/socket-token──▶ Next.js ──{ token }──▶ Browser (kept in memory only)
Browser ══ io(url, { auth: { token } }) ══▶ Kloudspot Socket.IO (live occupancy, alerts)
```

- **Backend-for-frontend.** The browser never calls Kloudspot's REST API. Server Components and server actions read the session cookie and call Kloudspot with the JWT. The browser only receives rendered data.
- **Server Components with streaming.** Each dashboard widget is an async Server Component inside its own `<Suspense>`. The four analytics calls (plus the previous-day comparisons) run in parallel, and each widget appears as soon as its own data arrives.
- **The URL holds the view.** `parseView` turns `?site=&date=&page=` into a valid view and never throws: unknown or hand-edited values fall back to defaults.
- **One socket for the signed-in app.** `RealtimeProvider` lives in the shared layout, so the connection and the alerts list survive moving between pages. Incoming payloads pass through normalizers that ignore anything they can't read.
- **Past days are cached.** Two hours after a day ends, its analytics are kept in server memory; today's are always fetched fresh.

```
src/
  proxy.ts                 route guard (redirects without a session cookie)
  lib/                     time.ts (site-timezone day ranges), format.ts, view.ts, pages.ts,
                           session.ts (cookie), kloudspot.ts (server-only API client)
  realtime/                events.ts (payload normalizers), card-state.ts, RealtimeProvider.tsx
  app/login, app/(app)/dashboard, app/(app)/entries, app/api/socket-token, app/session-expired
  components/              charts, metric strip, entries table, live card, alerts drawer
scripts/mock-socket.mjs    dev-only Socket.IO stand-in
```

## Security model

- The JWT is stored in an **httpOnly, SameSite=Lax cookie** (also `Secure` in production) whose lifetime matches the token's own expiry (1 hour). Page JavaScript can't read it, so an XSS bug can't simply copy it out of storage.
- All REST calls are made server-side. Tokens, cookies and request headers are never logged and never put in a URL.
- An expired or invalid token (Kloudspot returns 403) clears the cookie and sends the user back to sign in, without a redirect loop.

**Remaining exposure.** Socket.IO needs the JWT in its handshake and the browser can't read the httpOnly cookie, so `/api/socket-token` hands the token to the page, which keeps it only in a local variable. Script running on our own origin could call that endpoint too. The exposure is limited to same-origin requests and to the token's 1-hour life.

**How I'd close it in production:** relay the socket through our own server. The server holds the Kloudspot connection using the cookie and forwards events to the browser, so the JWT never reaches client code. Vercel Functions now support WebSockets, which makes this practical. I chose the direct client connection the brief describes for this take-home and documented the trade-off here.

## Known limitations

- **Socket events are undocumented.** The `live_occupancy` and `alert` shapes in `src/realtime/events.ts` come from payloads captured on staging on 15 December 2026, and those samples are the test fixtures. If Kloudspot changes a shape, the normalizers ignore the event instead of crashing; in development every incoming event is logged with `socket.onAny`, so the change is visible.
- **Staging analytics can be slow.** Calls took 4 to 40+ seconds while I was building this, and at times didn't answer at all; on 15 December whole pages loaded in 1 to 3 seconds. Each widget waits up to 45 s and then offers a retry; past days are cached after their first load.
- The Swagger example site ID (`SITE-AE-DXB-001`) is rejected by the API. Real site IDs are UUIDs from `GET /api/sites`, which the app loads.
- Entry records include a `gender` field that Swagger doesn't document; the table uses it.
- **`entryLocal` and `exitLocal` hold UTC, not the site's time** (checked against `entryUtc` at all five sites). The table formats `entryUtc` and `exitUtc` in the site's timezone instead. The chart buckets' `local` field is correct.
- An invalid or expired token returns 403 (not 401), and `/api/health`, labelled a public health check, also requires a token.

## Deliberately left out

- The **English/Arabic toggle** from the Figma. Right-to-left layout touches every component and isn't in the written brief, so I spent the time on states, timezones and the real-time path instead.
- **Admin endpoints** (`/api/user/create`, `/api/sim/*`), which the test accounts aren't authorised to use.
