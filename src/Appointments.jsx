import { CalendarRange } from 'lucide-react'
import { when, timeLabel } from './utils'
import { ViewAll, Logo, Empty } from './ui'
export function Appointments({
  list,
  edit,
  compact = false,
  title = 'Upcoming interviews',
}) {
  return (
    <section className="panel schedule">
      <header>
        <h2>{title}</h2>
        {compact ? <ViewAll page="interviews" /> : <CalendarRange size={19} />}
      </header>
      {list.length ? (
        (compact ? list.slice(0, 3) : list).map((job) => (
          <button
            className="appointment"
            key={job._id}
            onClick={() => edit(job)}
          >
            <Logo company={job.company} />
            <div className="min-w-0 flex-1">
              <strong>{job.company}</strong>
              <span>{compact ? job.round : job.role + ' · ' + job.round}</span>
            </div>
            <div className="text-right">
              <strong>{when(job.interviewAt)}</strong>
              <span>{timeLabel(job.interviewAt)}</span>
            </div>
          </button>
        ))
      ) : (
        <Empty title="No interviews scheduled">
          Schedule one from an application.
        </Empty>
      )}
    </section>
  )
}
