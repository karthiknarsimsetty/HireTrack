import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import mongoose from 'mongoose'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { createApp } from '../server/app.js'
import { User, Application, Revocation } from '../server/models.js'
import { localMongo } from '../server/local.js'

let mongo
const secret = 'test-only-key-'.repeat(4)
const app = createApp({ secret, dev: true, secure: false })
const account = {
  name: 'Test User',
  email: 'a@example.org',
  password: 'str0ng password',
}
const job = {
  company: 'Acme',
  role: 'Designer',
  applied: '2026-12-01',
  status: 'Applied',
}
async function register(email) {
  const agent = request.agent(app)
  await agent
    .post('/api/auth/register')
    .send({ ...account, email })
    .expect(201)
  return agent
}
before(async () => {
  mongo = await localMongo()
  await mongoose.connect(mongo.getUri('test'))
  await Promise.all([User.init(), Application.init()])
})
after(async () => {
  await mongoose.disconnect()
  await mongo?.stop()
})

test('registration hashes passwords, normalizes email, protects cookie and rejects duplicates', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ ...account, email: 'A@example.org' })
    .expect(201)
  assert.equal(res.body.email, account.email)
  assert.equal(res.body.passwordHash, undefined)
  assert.match(res.headers['set-cookie'][0], /HttpOnly.*SameSite=Lax/)
  const user = await User.findOne({ email: account.email }).select(
    '+passwordHash',
  )
  assert.notEqual(user.passwordHash, account.password)
  assert.ok(await bcrypt.compare(account.password, user.passwordHash))
  await request(app).post('/api/auth/register').send(account).expect(409)
})
test('invalid credentials, login, session and logout', async () => {
  const agent = request.agent(app)
  const { email, password } = account
  await agent
    .post('/api/auth/login')
    .send({ email, password: 'wrong password' })
    .expect(401)
  const res = await agent
    .post('/api/auth/login')
    .send({ email, password })
    .expect(200)
  await agent.get('/api/auth/me').expect(200)
  await agent.post('/api/auth/logout').send({}).expect(204)
  await request(app)
    .get('/api/auth/me')
    .set('Cookie', res.headers['set-cookie'][0].split(';')[0])
    .expect(401)
  await agent.get('/api/applications').expect(401)
  await agent
    .get('/api/applications')
    .set('Cookie', 'hiretrack=bad.token.value')
    .expect(401)
})
test('logout revokes only the current session of a shared account', async () => {
  const email = 'sessions@example.org'
  await register(email)
  async function login() {
    const agent = request.agent(app)
    const res = await agent
      .post('/api/auth/login')
      .send({ email, password: account.password })
      .expect(200)
    const header = res.headers['set-cookie'][0]
    assert.match(header, /HttpOnly/)
    const cookie = header.split(';')[0]
    const { jti } = jwt.verify(cookie.split('=')[1], secret, {
      algorithms: ['HS256'],
    })
    await agent.get('/api/auth/me').expect(200)
    return { agent, cookie, jti }
  }
  const a = await login()
  const b = await login()
  assert.notEqual(a.jti, b.jti)
  await a.agent.post('/api/auth/logout').send({}).expect(204)
  await request(app).get('/api/auth/me').set('Cookie', a.cookie).expect(401)
  await b.agent.get('/api/auth/me').expect(200)
  assert.ok(await Revocation.exists({ _id: a.jti }))
  assert.equal(await Revocation.exists({ _id: b.jti }), null)
})

test('bad inputs and non-JSON writes fail safely', async () => {
  await request(app)
    .post('/api/auth/register')
    .send({ ...account, password: 'x' })
    .expect(400)
  await request(app)
    .post('/api/auth/register')
    .send({ ...account, password: '🌸'.repeat(19) })
    .expect(400)
  await request(app).post('/api/auth/register').send('text').expect(415)
  const agent = await register('invalid@example.org')
  for (const fields of [
    { company: ' ' },
    { status: 'unknown' },
    { applied: '2025-02-29' },
    { link: 'javascript:alert(1)' },
    { status: 'Interview Scheduled' },
    { owner: 'x' },
    { history: [] },
    { revision: 1 },
    { deadline: '2026-11-30' },
  ]) {
    await agent
      .post('/api/applications')
      .send({ ...job, ...fields })
      .expect(400)
  }
  await agent.get('/api/applications/bad').expect(404)
})
test('CRUD, interview changes and owner isolation', async () => {
  const alice = await register('alice@example.org'),
    bob = await register('bob@example.org')
  const url = '/api/applications'
  const { body } = await alice.post(url).send(job).expect(201)
  const route = url + '/' + body._id
  assert.equal(body.owner, undefined)
  await bob.get(url).expect(200, [])
  await bob.get(route).expect(404)
  await bob.put(route).send(job).expect(404)
  await bob.delete(route).send({}).expect(404)
  const scheduled = {
    ...job,
    status: 'Interview Scheduled',
    round: 'Technical interview',
    interviewAt: '2026-12-20T16:00:00.000Z',
    notes: 'Panel',
  }
  await alice.put(route).set('If-Match', '"0"').send(scheduled).expect(200)
  const record = await alice.get(route).expect(200)
  assert.equal(record.body.interviewAt, scheduled.interviewAt)
  assert.equal(record.body.notes, 'Panel')
  const changed = await alice
    .put(route)
    .set('If-Match', '"1"')
    .send({ ...scheduled, status: 'Selected' })
    .expect(200)
  assert.equal(changed.body.interviewAt, null)
  assert.equal(changed.body.history[1].interviewAt, scheduled.interviewAt)
  await alice.delete(route).set('If-Match', '"2"').send({}).expect(204)
  await alice.get(route).expect(404)
})
test('a concurrent edit and delete using the same revision cannot both win', async () => {
  const agent = await register('race@example.org')
  const created = await agent.post('/api/applications').send(job).expect(201)
  const id = created.body._id
  const route = '/api/applications/' + id
  const revision = created.headers.etag
  const [edit, removal] = await Promise.all([
    agent.put(route).set('If-Match', revision).send({ ...job, notes: 'Edited' }),
    agent.delete(route).set('If-Match', revision).send({}),
  ])
  const stored = await Application.findById(id)
  if (edit.status === 200) {
    assert.equal(removal.status, 412)
    assert.equal(stored.notes, 'Edited')
    assert.equal(stored.__v, 1)
  } else {
    assert.equal(removal.status, 204)
    // A delete before the initial read gives 404, after the read gives 412.
    assert.ok([404, 412].includes(edit.status))
    assert.equal(stored, null)
  }
})

test('sample data is isolated and expiring, and production disables demo access', async () => {
  const demo = request.agent(app)
  await demo.post('/api/auth/demo').send({ offset: -330 }).expect(201)
  const { body } = await demo.get('/api/applications').expect(200)
  assert.ok(body.length > 30)
  assert.equal(body.filter((j) => j.interviewAt).length, 5)
  assert.ok((await Application.findById(body[0]._id)).expiresAt)
  await request(createApp({ secret }))
    .get('/api/config')
    .expect(200, { demo: false, hasSession: false })
  await request(createApp({ secret }))
    .post('/api/auth/demo')
    .send({ offset: 0 })
    .expect(401)
})

test('the timeline preserves reschedules and skips changes to private notes', async () => {
  const agent = await register('history@example.org')
  const url = '/api/applications'
  const created = await agent.post(url).send(job).expect(201)
  const route = url + '/' + created.body._id
  let etag = created.headers.etag
  const change = async (fields) => {
    const response = await agent
      .put(route)
      .set('If-Match', etag)
      .send(fields)
      .expect(200)
    etag = response.headers.etag
    return response.body
  }
  const first = {
    ...job,
    status: 'Interview Scheduled',
    round: 'Recruiter call',
    interviewAt: '2030-02-10T08:00:00.000Z',
  }
  const next = { ...first, interviewAt: '2030-02-11T09:00:00.000Z' }
  await change(first)
  await change({ ...first, notes: 'private notes' })
  await change(next)
  await change({ ...job, status: 'Selected' })
  const { body } = await agent.get(route).expect(200)
  assert.equal(body.revision, 4)
  assert.deepEqual(
    body.history.map((h) => h.status),
    ['Applied', 'Interview Scheduled', 'Interview Scheduled', 'Selected'],
  )
  assert.deepEqual(
    body.history.map((h) => h.interviewAt),
    [null, first.interviewAt, next.interviewAt, null],
  )
  assert.ok(body.history.every((h) => !('notes' in h)))
  assert.equal(body.interviewAt, null)
})

test('two concurrent edits have one winner and a stale delete cannot remove it', async () => {
  const agent = await register('tabs@example.org')
  const created = await agent.post('/api/applications').send(job).expect(201)
  const url = '/api/applications/' + created.body._id
  const etag = created.headers.etag
  await agent.put(url).send(job).expect(428)
  await agent.delete(url).send({}).expect(428)
  const responses = await Promise.all(
    ['Online Assessment', 'Selected'].map((status) =>
      agent
        .put(url)
        .set('If-Match', etag)
        .send({ ...job, status }),
    ),
  )
  assert.deepEqual(responses.map((r) => r.status).sort(), [200, 412])
  await agent.delete(url).set('If-Match', etag).send({}).expect(412)
  const winner = responses.find((r) => r.status === 200)
  const current = await agent.get(url).expect(200)
  assert.deepEqual(current.body, winner.body)
  assert.equal(current.body.history.length, 2)
})

test('demo records from before timeline tracking keep their original appointment', async () => {
  const agent = request.agent(app)
  await agent.post('/api/auth/demo').send({ offset: 0 }).expect(201)
  const { body } = await agent.get('/api/applications')
  const original = body.find((j) => j.interviewAt)
  const { body: changed } = await agent
    .put('/api/applications/' + original._id)
    .set('If-Match', '"0"')
    .send({ ...job, status: 'Rejected' })
    .expect(200)
  assert.equal(changed.history[0].interviewAt, original.interviewAt)
  assert.equal(changed.history[0].at, original.updatedAt)
  assert.equal(changed.history[1].status, 'Rejected')
})

test('weekly goals persist per account with integer limits', async () => {
  const user = await register('goals@example.org')
  await user.put('/api/goal').send({ weeklyGoal: 0 }).expect(400)
  await user.put('/api/goal').send({ weeklyGoal: 3.5 }).expect(400)
  await user.put('/api/goal').send({ weeklyGoal: 18 }).expect(200)
  assert.equal((await user.get('/api/auth/me')).body.weeklyGoal, 18)
  const secondary = createApp({
    secret,
    secure: false,
    cookieName: 'hiretrack_5174',
  })
  const session = await user
    .post('/api/auth/login')
    .send({ email: 'goals@example.org', password: account.password })
    .expect(200)
  await request(secondary)
    .get('/api/auth/me')
    .set('Cookie', session.headers['set-cookie'][0].split(';')[0])
    .expect(401)
})

test('PDFs stay private, cannot be attached by another user and detach on deletion', async () => {
  const alice = await register('files@example.org'),
    bob = await register('files2@example.org')
  const pdf = Buffer.from(
    '%PDF-1.7\n1 0 obj\n<</Type /Catalog>>\nendobj\n%%EOF',
  )
  const url = '/api/resumes'
  const send = (content) =>
    alice
      .post(url + '?name=designer.pdf')
      .type('application/pdf')
      .send(content)
  await request(app).get(url).expect(401)
  await send(Buffer.from('wrong')).expect(400)
  await send(Buffer.alloc(2097153)).expect(413)
  const file = (await send(pdf).expect(201)).body
  assert.equal(file.content, undefined)
  const link = url + '/' + file._id
  await bob.get(url).expect(200, [])
  await bob.get(link).expect(404)
  await bob.delete(link).send({}).expect(404)
  const fields = {
    ...job,
    resumeId: file._id,
    salary: '6 LPA',
    description: 'Product team',
  }
  await bob.post('/api/applications').send(fields).expect(400)
  const record = (
    await alice.post('/api/applications').send(fields).expect(201)
  ).body
  assert.equal(record.resumeId, file._id)
  const download = await alice.get(link).expect(200)
  assert.match(download.headers['content-disposition'], /^attachment/)
  assert.deepEqual(download.body, pdf)
  const list = await alice.get(url).expect(200)
  assert.equal(list.body[0].content, undefined)
  await alice.delete(link).send({}).expect(204)
  await alice.get(link).expect(404)
  const detached = await alice
    .get('/api/applications/' + record._id)
    .expect(200)
  assert.equal(detached.body.resumeId, '')
  assert.equal(detached.body.revision, 1)
  assert.equal(detached.body.description, fields.description)
})
