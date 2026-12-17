import 'dotenv/config'
import { randomBytes } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import path from 'node:path'
import mongoose from 'mongoose'
import express from 'express'
import { createApp } from './app.js'
import { Application, User } from './models.js'

const dev = process.argv.includes('--dev')
const port = Number(process.env.PORT || 5173)
async function developmentSecret() {
  await mkdir('.local', { recursive: true })
  const file = '.local/session.key'
  try {
    await writeFile(file, randomBytes(48).toString('hex'), {
      flag: 'wx',
      mode: 0o600,
    })
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
  }
  return readFile(file, 'utf8')
}
const secret =
  process.env.JWT_SECRET || (dev ? await developmentSecret() : null)
const app = createApp({
  secret,
  dev,
  demoEnabled: dev || process.env.ENABLE_DEMO === 'true',
  // Cookies are shared across ports on the same host. Keep secondary local copies independent.
  cookieName: dev && port !== 5173 ? 'hiretrack_' + port : 'hiretrack',
  secure: process.env.SECURE_COOKIE
    ? process.env.SECURE_COOKIE === 'true'
    : !dev,
})
if (!dev && process.env.TRUST_PROXY_HOPS === '1') app.set('trust proxy', 1)
app.get('/healthz', (req, res) =>
  res
    .status(mongoose.connection.readyState === 1 ? 200 : 503)
    .json({ ready: mongoose.connection.readyState === 1 }),
)
let database, vite
let uri = process.env.MONGODB_URI
if (!uri) {
  if (!dev) throw Error('Set MONGODB_URI to start production.')
  database = await (await import('./local.js')).localMongo(true)
  uri = database.getUri('hiretrack')
  console.log('Local MongoDB for Compass', uri)
}
await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 })
await Promise.all([User.init(), Application.init()])
const server = createServer(app)
if (dev) {
  const { createServer: createVite } = await import('vite')
  vite = await createVite({ server: { middlewareMode: true, ws: { server } } })
  app.use(vite.middlewares)
} else {
  app.use(express.static('dist'))
  app.get('/{*path}', (req, res) =>
    res.sendFile(path.resolve('dist/index.html')),
  )
}
const host = dev ? '127.0.0.1' : process.env.BIND_ADDRESS || '0.0.0.0'
server.listen(port, host, () =>
  console.log(
    'HireTrack listening on http://127.0.0.1:' + server.address().port,
  ),
)
async function stop() {
  server.close()
  await vite?.close()
  await mongoose.disconnect()
  await database?.stop()
}
process.once('SIGINT', stop)
process.once('SIGTERM', stop)
