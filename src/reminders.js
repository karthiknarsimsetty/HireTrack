import { dayKey, shiftDay, statuses } from '../shared.js'

// Both kinds of reminders use the same seven local calendar days, even across a clock change.
export function remindersFor(jobs, now) {
  const today = dayKey(new Date(now))
  const last = shiftDay(today, 6)
  const reminders = []
  for (const job of jobs) {
    if (statuses.slice(3).includes(job.status)) continue
    if (job.deadline && job.deadline <= last) {
      const overdue = job.deadline < today
      const date = new Date(job.deadline + 'T00:00:00')
      reminders.push({
        job,
        at: date.getTime(),
        overdue,
        text:
          (overdue
            ? 'Overdue'
            : job.deadline === today
              ? 'Due today'
              : 'Deadline') +
          ' · ' +
          date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      })
    }
    if (job.interviewAt) {
      const appointment = new Date(job.interviewAt)
      if (appointment.getTime() >= now && dayKey(appointment) <= last) {
        const label =
          dayKey(appointment) === today
            ? 'Today'
            : appointment.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
              })
        const time = appointment.toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
        })
        reminders.push({
          job,
          at: appointment.getTime(),
          text: job.round + ' · ' + label + ' · ' + time,
        })
      }
    }
  }
  return reminders.sort((a, b) => a.at - b.at)
}
