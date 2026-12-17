import { statuses, shiftDay, dayKey } from '../shared.js'
export function insights(jobs, today) {
  const monday = shiftDay(
    today,
    -((new Date(today + 'T12:00:00').getDay() + 6) % 7),
  )
  let interviews = 0,
    offers = 0,
    totalDays = 0,
    responses = 0,
    week = 0
  const waiting = []
  for (const job of jobs) {
    const history = job.history || []
    const reached =
      job.status === statuses[2] ||
      history.some((e) => e.status === statuses[2])
    if (reached) {
      interviews++
      if (job.status === statuses[3]) offers++
    }
    if (job.applied >= monday && job.applied <= today) week++
    // A first change from Applied is a response proxy. Exclude imported outcomes with unknown dates.
    if (history[0]?.status === statuses[0]) {
      const response = history.find((e) => e.status !== statuses[0])
      if (response) {
        const elapsed =
          (Date.parse(dayKey(new Date(response.at))) -
            Date.parse(job.applied)) /
          86400000
        if (elapsed >= 0) {
          responses++
          totalDays += elapsed
        }
      }
    }
    if (job.status === statuses[0]) {
      const dates = [job.applied, job.lastContact || '']
      if (history.length > 1) dates.push(dayKey(new Date(history.at(-1).at)))
      const last = dates.sort().at(-1)
      if (last <= shiftDay(today, -7))
        waiting.push({
          job,
          days: (Date.parse(today) - Date.parse(last)) / 86400000,
        })
    }
  }
  return {
    interviews,
    offers,
    week,
    responses,
    avg: responses ? (totalDays / responses).toFixed(1) : null,
    waiting: waiting.sort((a, b) => b.days - a.days),
  }
}
