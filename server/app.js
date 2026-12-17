import express from 'express'
import { randomUUID } from 'node:crypto'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import cookies from 'cookie-parser'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { User, Revocation } from './models.js'
import { applications } from './applications.js'
import { createDemo } from './demo.js'
import { registration, login } from './validation.js'

const profile = ({ name, email, demo }) => ({
  name,
  email: demo ? '' : email,
  demo,
})

const fail = (res, status, message) => res.status(status).json({ message })

export function createApp({ secret, dev = false, secure = true }) {
  if (!secret || secret.length < 32)
    throw Error('JWT_SECRET must have at least 32 characters.')
  const app = express()
  app.use(
    helmet(
      dev
        ? { contentSecurityPolicy: false, strictTransportSecurity: false }
        : {},
    ),
  )
  const api = express.Router()
  app.use('/api', api)
  api.use(
    cookies(),
    (req, res, next) => {
      res.set('Cache-Control', 'no-store')
      if (!['GET', 'HEAD'].includes(req.method) && !req.is('application/json'))
        return fail(res, 415, 'Use a JSON request body.')
      next()
    },
    express.json({ limit: '32kb' }),
  )
  const limit = rateLimit({
    windowMs: 15 * 60000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many attempts. Try again in 15 minutes.' },
  })
  const options = { httpOnly: true, secure, sameSite: 'lax', path: '/' }
  const signIn = (res, user, status = 200) => {
    const token = jwt.sign({ sub: user.id }, secret, {
      algorithm: 'HS256',
      expiresIn: '24h',
      jwtid: randomUUID(),
    })
    res
      .cookie('hiretrack', token, { ...options, maxAge: 86400000 })
      .status(status)
      .json(profile(user))
  }
  api.get('/config', (req, res) =>
    res.json({ demo: dev, hasSession: Boolean(session(req)) }),
  )
  api.post('/auth/register', limit, async (req, res) => {
    const { name, email, password } = registration.parse(req.body)
    const user = await User.create({
      name,
      email,
      passwordHash: await bcrypt.hash(password, 12),
    })
    signIn(res, user, 201)
  })
  api.post('/auth/login', limit, async (req, res) => {
    const { email, password } = login.parse(req.body)
    const user = await User.findOne({ email, demo: false }).select(
      '+passwordHash',
    )
    if (!user || !(await bcrypt.compare(password, user.passwordHash)))
      return fail(res, 401, 'Incorrect email or password.')
    signIn(res, user)
  })
  if (dev)
    api.post('/auth/demo', limit, async (req, res) => {
      const offset = z.number().int().min(-840).max(840).parse(req.body.offset)
      signIn(res, await createDemo(offset), 201)
    })
  function session(req) {
    try {
      return jwt.verify(req.cookies.hiretrack, secret, {
        algorithms: ['HS256'],
      })
    } catch {
      return null
    }
  }
  api.post('/auth/logout', async (req, res) => {
    const claims = session(req)
    if (claims)
      await Revocation.updateOne(
        { _id: claims.jti },
        { $set: { expiresAt: new Date(claims.exp * 1000) } },
        { upsert: true },
      )
    res.clearCookie('hiretrack', options).sendStatus(204)
  })
  api.use(async (req, res, next) => {
    const claims = session(req)
    if (!claims || (await Revocation.exists({ _id: claims.jti })))
      return fail(res, 401, 'Please sign in to continue.')
    req.user = await User.findById(claims.sub)
    if (!req.user || req.user.expiresAt <= new Date())
      return fail(res, 401, 'Session expired. Please sign in again.')
    next()
  })
  api.get('/auth/me', (req, res) => res.json(profile(req.user)))
  api.use('/applications', applications)
  api.use((req, res) => fail(res, 404, 'Endpoint not found.'))
  api.use((err, req, res, next) => {
    if (err instanceof z.ZodError) return fail(res, 400, err.issues[0].message)
    if (err.code === 11000)
      return fail(res, 409, 'That email is already registered.')
    if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large')
      return fail(res, err.status, 'Invalid request body.')
    console.error('API error', err.name)
    fail(res, 500, 'Something went wrong. Please try again.')
  })
  return app
}
