import test from 'node:test'
import assert from 'node:assert/strict'
import { insights } from '../src/analytics.js'

test('interviews count once per application, even after rescheduling', () => {
  const start = { status: 'Applied', at: '2026-12-12T12:00:00' }
  const meeting = { status: 'Interview Scheduled', at: '2026-12-14T10:00:00' }
  const jobs = [
    {
      status: 'Selected',
      applied: '2026-12-12',
      history: [start, meeting, meeting, { status: 'Selected' }],
    },
    {
      status: 'Selected',
      applied: '2026-12-14',
      history: [{ status: 'Selected' }],
    },
    {
      status: 'Rejected',
      applied: '2026-12-15',
      history: [meeting, { status: 'Rejected' }],
    },
    { status: 'Applied', applied: '2026-12-10' },
    { status: 'Applied', applied: '2026-12-01', lastContact: '2026-12-15' },
  ]
  const result = insights(jobs, '2026-12-17')
  assert.equal(result.week, 2)
  assert.equal(result.responses, 1)
  assert.equal(result.avg, '2.0')
  assert.equal(result.interviews, 2)
  assert.equal(result.offers, 1)
  assert.deepEqual(result.waiting, [{ job: jobs[3], days: 7 }])
})
test('a new account has no estimated response time and no follow-ups', () => {
  const result = insights([], '2026-12-17')
  assert.equal(result.avg, null)
  assert.equal(result.week, 0)
  assert.deepEqual(result.waiting, [])
})
