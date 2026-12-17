import { useState } from 'react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Flag,
} from 'lucide-react'
import { dayKey, shiftDay, statuses } from '../shared'
import { timeLabel, today, dateLabel } from './utils'
import { Logo } from './ui'
export function calendarItems(jobs) {
  const events = new Map()
  function add(day, job, type) {
    if (!events.has(day)) events.set(day, [])
    events.get(day).push({ job, type })
  }
  for (const job of jobs) {
    if (job.interviewAt)
      add(dayKey(new Date(job.interviewAt)), job, 'interview')
    if (job.deadline && !statuses.slice(3).includes(job.status))
      add(job.deadline, job, 'deadline')
  }
  for (const list of events.values())
    list.sort((a, b) =>
      (a.job.interviewAt || '').localeCompare(b.job.interviewAt || ''),
    )
  return events
}
export function Calendar({ jobs, edit }) {
  const events = calendarItems(jobs)
  const [selected, choose] = useState(
    () =>
      [...events.keys()]
        .filter((d) => d >= today() && d.slice(0, 7) === today().slice(0, 7))
        .sort()[0] || today(),
  )
  const month = selected.slice(0, 7) + '-01'
  const first = new Date(month + 'T12:00:00')
  const start = shiftDay(month, -((first.getDay() + 6) % 7))
  const items = events.get(selected) || []
  function move(n) {
    const d = new Date(first)
    d.setMonth(d.getMonth() + n)
    const key = dayKey(d)
    choose(
      [...events.keys()]
        .filter((k) => k.startsWith(key.slice(0, 7)))
        .sort()[0] || key,
    )
  }
  return (
    <div className="calendar-layout">
      <section className="panel calendar">
        <header>
          <h2>
            {first.toLocaleDateString('en-US', {
              month: 'long',
              year: 'numeric',
            })}
          </h2>
          <div>
            <button className="secondary" onClick={() => choose(today())}>
              Today
            </button>
            <button
              className="icon-btn"
              aria-label="Previous month"
              onClick={() => move(-1)}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              className="icon-btn"
              aria-label="Next month"
              onClick={() => move(1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </header>
        <div className="month-grid">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
            <strong key={d}>{d}</strong>
          ))}
          {Array.from({ length: 42 }, (_, index) => {
            const date = shiftDay(start, index),
              list = events.get(date) || []
            return (
              <button
                key={date}
                aria-label={
                  dateLabel(date, true) + ' · ' + list.length + ' events'
                }
                className={
                  date === today()
                    ? 'today'
                    : date.slice(0, 7) !== selected.slice(0, 7)
                      ? 'outside'
                      : ''
                }
                aria-pressed={date === selected}
                onClick={() => choose(date)}
              >
                <span>{Number(date.slice(-2))}</span>
                <div>
                  {list.slice(0, 3).map(({ type, job }) => (
                    <i key={job._id + type} className={type} />
                  ))}
                </div>
              </button>
            )
          })}
        </div>
        <div className="legend">
          <i className="interview" /> Interview <i className="deadline" />{' '}
          Deadline
        </div>
      </section>
      <section className="panel calendar-day">
        <header>
          <h2>{dateLabel(selected, true)}</h2>
          <CalendarDays size={19} />
        </header>
        {!items.length && (
          <div className="empty">
            <Clock3 size={22} />
            No events for this day
          </div>
        )}
        {items.map(({ type, job }) => (
          <button
            className="agenda"
            key={job._id + type}
            onClick={() => edit(job)}
          >
            <Logo company={job.company} />
            <div>
              <strong>{job.company}</strong>
              <p>{job.role}</p>
              <small>
                {type === 'deadline' ? (
                  <>
                    <Flag size={13} />
                    Deadline
                  </>
                ) : (
                  <>
                    <Clock3 size={13} />
                    {timeLabel(job.interviewAt)} · {job.round}
                  </>
                )}
              </small>
            </div>
          </button>
        ))}
        <button
          className="secondary"
          onClick={() =>
            edit({
              status: statuses[2],
              interviewAt: new Date(selected + 'T10:00:00').toISOString(),
            })
          }
        >
          Schedule for {dateLabel(selected)}
        </button>
      </section>
    </div>
  )
}
