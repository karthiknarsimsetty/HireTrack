import { randomUUID } from 'node:crypto'
import { Application, User } from './models.js'
import { statuses, rounds, shiftDay } from '../shared.js'

const companies = [
  'Stripe',
  'Google',
  'Figma',
  'Spotify',
  'Notion',
  'Linear',
  'Airbnb',
  'Vercel',
  'Dropbox',
  'Shopify',
  'GitHub',
  'Netflix',
  'Apple',
  'Atlassian',
  'Meta',
  'Uber',
  'Pinterest',
  'Coinbase',
  'Microsoft',
  'Slack',
]
const roles = [
  'Frontend Developer',
  'Product Designer',
  'Software Engineer',
  'UX Designer',
  'Full Stack Developer',
  'Backend Engineer',
  'UI Engineer',
  'Data Analyst',
  'Product Manager',
  'Design Engineer',
]
const locations = [
  'Remote',
  'Bengaluru, IN',
  'San Francisco, CA',
  'New York, NY',
  'Remote',
  'Hyderabad, IN',
  'London, UK',
]
const appointments = new Map([
  [1, [1, 10, 0, 1]],
  [2, [2, 14, 30, 2]],
  [6, [4, 11, 0, 5]],
  [15, [6, 16, 0, 0]],
  [25, [8, 9, 30, 4]],
])

export async function createDemo(offset) {
  const expiresAt = new Date(Date.now() + 86400000)
  const user = await User.create({
    name: 'Alex Morgan',
    email: randomUUID() + '@demo.invalid',
    demo: true,
    expiresAt,
  })
  const today = new Date(Date.now() - offset * 60000).toISOString().slice(0, 10)
  const entries = []
  const counts = [3, 2, 4, 6, 3, 2, 4, 5, 3, 1, 2, 4, 2, 1, 2, 1, 0, 1, 0, 2]
  for (const [days, count] of counts.entries()) {
    for (let i = 0; i < count; i++) {
      const n = entries.length
      const type = appointments.has(n)
        ? 2
        : [3, 24, 38].includes(n)
          ? 3
          : [7, 9, 13, 14, 19, 21, 31, 35, 42].includes(n)
            ? 4
            : n % 5 === 4
              ? 1
              : 0
      const entry = {
        owner: user.id,
        expiresAt,
        company: companies[n % companies.length],
        role: roles[(n + Math.floor(n / 20) * 3) % roles.length],
        location: locations[n % locations.length],
        applied: shiftDay(today, -days),
        status: statuses[type],
      }
      if (appointments.has(n)) {
        const [delta, h, m, r] = appointments.get(n)
        entry.interviewAt = new Date(
          Date.parse(shiftDay(today, delta)) + (h * 60 + m + offset) * 60000,
        )
        entry.round = rounds[r]
      }
      if (type === 1) entry.deadline = shiftDay(today, 3 + (n % 8))
      if (days >= 4 && type !== 0) {
        const at = (day, hour) =>
          new Date(Date.parse(day) + (hour * 60 + offset) * 60000)
        entry.history = [{ status: statuses[0], at: at(entry.applied, 9) }]
        if (type === 3 || (type === 4 && n % 2 === 1))
          entry.history.push({
            status: statuses[2],
            at: at(shiftDay(entry.applied, 1), 12),
            round: rounds[1],
            interviewAt: at(shiftDay(entry.applied, 2), 11),
          })
        entry.history.push({
          status: entry.status,
          at: at(shiftDay(entry.applied, 3), 14),
          round: entry.round,
          interviewAt: entry.interviewAt,
        })
      }
      entries.push(entry)
    }
  }
  await Application.insertMany(entries.reverse())
  return user
}
