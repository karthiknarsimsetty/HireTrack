export const statuses = [
  'Applied',
  'Online Assessment',
  'Interview Scheduled',
  'Selected',
  'Rejected',
]
export const rounds = [
  'Recruiter call',
  'Technical interview',
  'Portfolio review',
  'Design interview',
  'Hiring manager',
  'Final interview',
  'HR interview',
]
export const dayKey = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
export function shiftDay(day, n) {
  const date = new Date(day + 'T12:00:00Z')
  date.setUTCDate(date.getUTCDate() + n)
  return date.toISOString().slice(0, 10)
}
