import test from 'node:test'
import assert from 'node:assert/strict'
import { remindersFor } from '../src/reminders.js'

test('overdue items stay visible, closed jobs are omitted and next actions are sorted', () => {
  const now = new Date(2026, 11, 17, 13).getTime()
  const deadline = '2026-12-15'
  const jobs = [
    { status: 'Selected', deadline },
    { status: 'Rejected', deadline },
    { status: 'Applied', deadline: '2026-12-20' },
    {
      status: 'Interview Scheduled',
      round: 'Final interview',
      interviewAt: new Date(2026, 11, 17, 14).toISOString(),
    },
    { status: 'Applied', deadline },
    { status: 'Applied', deadline: '2026-12-17' },
  ]
  const result = remindersFor(jobs, now)
  assert.deepEqual(
    result.map((r) => r.job),
    [jobs[4], jobs[5], jobs[3], jobs[2]],
  )
  assert.equal(result[0].overdue, true)
  assert.match(result[1].text, /Due today/)
})

test('interview and deadline windows end on the same local day across a year boundary', () => {
  const now = new Date(2026, 11, 27, 10).getTime()
  const dates = [
    new Date(2026, 11, 27, 9),
    new Date(2027, 0, 2, 23, 59),
    new Date(2027, 0, 3, 0, 0),
  ]
  const jobs = dates.map((date) => ({
    status: 'Interview Scheduled',
    round: 'HR interview',
    interviewAt: date.toISOString(),
  }))
  jobs.push(
    { status: 'Applied', deadline: '2027-01-03' },
    { status: 'Applied', deadline: '2027-01-02' },
  )
  assert.deepEqual(
    remindersFor(jobs, now).map((r) => r.job),
    [jobs[4], jobs[1]],
  )
})
