import { CalendarDays, Check } from 'lucide-react'
import './timeline.css'
import { Logo, Badge } from './ui'
import { dateLabel, timeLabel } from './utils'
import { dayKey } from '../shared'

function localTime(value) {
  return dateLabel(dayKey(new Date(value)), true) + ' · ' + timeLabel(value)
}
export function Timeline({ item, close }) {
  const events = [...(item.history || [])].reverse()
  return (
    <div className="history">
      <div className="history-company">
        <Logo company={item.company} />
        <div>
          <h3>{item.company}</h3>
          <p>
            {item.role} · Applied {dateLabel(item.applied, true)}
          </p>
        </div>
      </div>
      <ol aria-label="Application timeline">
        {events.map((entry, index) => {
          const earlier = events[index + 1]
          const rescheduled =
            entry.interviewAt &&
            earlier?.interviewAt &&
            entry.round === earlier.round
          return (
            <li key={index}>
              <span className="history-marker">
                {index === 0 && <Check size={12} strokeWidth={3} />}
              </span>
              <div className="history-line">
                <Badge status={entry.status} />
                <time dateTime={entry.at}>{localTime(entry.at)}</time>
              </div>
              {entry.interviewAt && (
                <div className="history-meeting">
                  <CalendarDays size={18} />
                  <div>
                    <strong>
                      {entry.round}
                      {rescheduled ? ' · Rescheduled' : ''}
                    </strong>
                    <p>{localTime(entry.interviewAt)}</p>
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ol>
      <footer>
        <button className="secondary" onClick={close}>
          Done
        </button>
      </footer>
    </div>
  )
}
