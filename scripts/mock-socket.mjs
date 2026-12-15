// Dev-only stand-in for Kloudspot's Socket.IO server, for when its simulator is stopped. Run: npm run mock:socket -- <siteId>, with NEXT_PUBLIC_SOCKET_URL=http://localhost:4001
// Event names and payloads copy the real ones (samples in src/realtime/events.test.ts).
import { randomUUID } from 'node:crypto'
import { Server } from 'socket.io'

const siteId = process.argv[2] ?? '8bd0d580-fdac-44a4-a6e4-367253099c4e' // Dubai Mall
const PORT = 4001
const zones = [
  { zoneId: 'z-high', name: 'HIGH Zone', severity: 'high' },
  { zoneId: 'z-medium', name: 'MEDIUM Zone', severity: 'medium' },
  { zoneId: 'z-low', name: 'LOW Zone', severity: 'low' },
]
const people = ['Ahmad Saleh', 'Lin Wei', 'Priya Nair', 'Omar Haddad', 'Sara Costa', 'Kenji Mori', 'Maya Levin']
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const counts = Object.fromEntries(zones.map((z) => [z.zoneId, 40 + Math.floor(Math.random() * 60)]))

const io = new Server(PORT, { cors: { origin: '*' } })

// Same contract as the real server: no token, no connection.
io.use((socket, next) => (socket.handshake.auth?.token ? next() : next(new Error('Authentication error'))))

io.on('connection', (socket) => console.log(`client connected (${socket.id})`))

setInterval(() => {
  for (const z of zones) {
    counts[z.zoneId] = Math.max(0, counts[z.zoneId] + Math.round((Math.random() - 0.45) * 8))
    const siteOccupancy = Object.values(counts).reduce((a, b) => a + b, 0)
    const male = Math.round(siteOccupancy * 0.54)
    io.emit('live_occupancy', {
      ts: Date.now(), siteId, siteOccupancy, zoneId: z.zoneId, zoneOccupancy: counts[z.zoneId],
      genderCount: { male, female: siteOccupancy - male },
    })
  }
  if (Math.random() < 0.6) {
    const z = pick(zones)
    io.emit('alert', {
      ts: Date.now(),
      eventId: randomUUID(),
      direction: pick(['entry', 'exit', 'zone-entry', 'zone-exit']),
      personName: pick(people),
      severity: z.severity,
      zoneName: z.name,
      zoneId: z.zoneId,
      siteName: 'Mock site',
      siteId,
    })
  }
}, 2000)

console.log(`mock socket on http://localhost:${PORT} for site ${siteId}`)
