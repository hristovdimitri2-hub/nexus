import { Server } from 'socket.io'
import { createServer } from 'http'

const httpServer = createServer((req, res) => {
  // REST endpoints
  if (req.method === 'GET' && req.url === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ status: 'ok', connections: io.engine.clientsCount }))
    return
  }

  if (req.method === 'POST' && req.url === '/api/emit') {
    let body = ''
    req.on('data', (chunk) => { body += chunk })
    req.on('end', () => {
      try {
        const payload = JSON.parse(body)
        const event = {
          type: payload.type || 'event',
          data: payload.data || {},
          timestamp: new Date().toISOString(),
        }
        io.emit('nexus:event', event)
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ status: 'broadcasted', event }))
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ error: 'Invalid JSON body' }))
      }
    })
    return
  }

  res.writeHead(404, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify({ error: 'Not found' }))
})

// CORS configuration - reads from env, defaults to '*' for development
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*'
const allowedOrigins = CORS_ORIGIN.split(',').map(o => o.trim())

const io = new Server(httpServer, {
  cors: {
    origin: (origin, callback) => {
      // Allow requests with no origin (server-to-server, curl, etc.)
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        callback(null, true)
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`))
      }
    },
    methods: ['GET', 'POST'],
  },
})

io.on('connection', (socket) => {
  console.log(`[NEXUS WS] Client connected: ${socket.id} (total: ${io.engine.clientsCount})`)

  // Send welcome message
  socket.emit('nexus:event', {
    type: 'connected',
    data: { message: 'NEXUS WebSocket активен' },
    timestamp: new Date().toISOString(),
  })

  // Listen for nexus events from clients and broadcast to all
  socket.on('nexus:event', (event: { type?: string; data?: unknown }) => {
    const broadcast = {
      type: event.type || 'event',
      data: event.data || {},
      timestamp: new Date().toISOString(),
    }
    console.log(`[NEXUS WS] Broadcasting event: ${broadcast.type}`)
    io.emit('nexus:event', broadcast)
  })

  socket.on('disconnect', (reason) => {
    console.log(`[NEXUS WS] Client disconnected: ${socket.id} (reason: ${reason}, total: ${io.engine.clientsCount})`)
  })
})

const PORT = Number(process.env.WS_PORT) || 3003
httpServer.listen(PORT, () => {
  console.log(`[NEXUS WS] Socket.IO server running on port ${PORT}`)
})
