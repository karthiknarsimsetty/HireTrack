import express from 'express'
import { randomUUID } from 'node:crypto'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import cookies from 'cookie-parser'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { User, Application, Revocation } from './models.js'
import { createDemo } from './demo.js'
import { registration, login, job } from './validation.js'

const profile = ({ name, email, demo }) => ({
  name,
  email: demo ? '' : email,
  demo,
})
const publicJob = '-owner -expiresAt -__v'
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
  api.get('/applications', async (req, res) => {
    res.json(
      await Application.find({ owner: req.user.id })
        .sort({ applied: -1, _id: -1 })
        .select(publicJob),
    )
  })
  api.post('/applications', async (req, res) => {
    const record = await Application.create({
      ...job.parse(req.body),
      owner: req.user.id,
      expiresAt: req.user.expiresAt,
    })
    res
      .status(201)
      .json(await Application.findById(record.id).select(publicJob))
  })
  const missing = (res) => fail(res, 404, 'Application not found.')
  api.param('id', (req, res, next, id) => {
    if (!/^[a-f0-9]{24}$/i.test(id)) return missing(res)
    req.filter = { owner: req.user.id, _id: id }
    next()
  })
  api.get('/applications/:id', async (req, res) => {
    const record = await Application.findOne(req.filter).select(publicJob)
    if (!record) return missing(res)
    res.json(record)
  })
  api.put('/applications/:id', async (req, res) => {
    const record = await Application.findOneAndUpdate(
      req.filter,
      { $set: job.parse(req.body) },
      { returnDocument: 'after', runValidators: true },
    ).select(publicJob)
    if (!record) return missing(res)
    res.json(record)
  })
  api.delete('/applications/:id', async (req, res) => {
    const result = await Application.deleteOne(req.filter)
    if (!result.deletedCount) return missing(res)
    res.sendStatus(204)
  })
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
