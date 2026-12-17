import { useState } from 'react'
import { Pencil, Target, ArrowRight } from 'lucide-react'
import { api, errorText, today } from './utils'
import { insights } from './analytics'
import { Logo, Modal } from './ui'
const percent = (n, total) =>
  total ? Math.round((n * 100) / total) + '%' : '—'
export function Analysis({ jobs, user, edit, onGoal }) {
  const { interviews, offers, week, responses, avg, waiting } = insights(
    jobs,
    today(),
  )
  const [dialog, show] = useState(false),
    [error, fail] = useState(''),
    [busy, lock] = useState(false)
  const goal = user.weeklyGoal || 10
  async function update(e) {
    e.preventDefault()
    lock(true)
    fail('')
    try {
      const { data } = await api.put('/goal', {
        weeklyGoal: Number(e.currentTarget.elements.goal.value),
      })
      onGoal(data.weeklyGoal)
      show(false)
    } catch (e) {
      fail(errorText(e))
    } finally {
      lock(false)
    }
  }
  return (
    <>
      <div className="analysis-cards">
        {[
          [
            'Interview rate',
            percent(interviews, jobs.length),
            interviews +
              ' of ' +
              jobs.length +
              ' applications reached an interview',
          ],
          [
            'Interview to offer',
            percent(offers, interviews),
            offers +
              ' selected after ' +
              interviews +
              ' reached the interview stage',
          ],
          [
            'First status change',
            avg === null ? '—' : avg + ' days',
            responses
              ? 'Average across ' + responses + ' tracked responses'
              : 'Waiting for a change from Applied',
          ],
        ].map(([title, value, help]) => (
          <article className="panel insight" key={title}>
            <h3>{title}</h3>
            <strong>{value}</strong>
            <p>{help}</p>
          </article>
        ))}
        <article className="panel insight goal">
          <h3>
            <Target size={17} />
            Weekly goal
            <button
              className="icon-btn"
              aria-label="Edit weekly goal"
              onClick={() => show(true)}
            >
              <Pencil size={15} />
            </button>
          </h3>
          <strong>
            {week} / {goal}
          </strong>
          <progress value={Math.min(week, goal)} max={goal} />
          <p>
            {week >= goal
              ? 'Goal reached this week'
              : goal - week + ' more by Sunday'}
          </p>
        </article>
      </div>
      <section className="panel follow">
        <header>
          <h2>Ready for follow-up</h2>
          <b>{waiting.length}</b>
        </header>
        {!waiting.length ? (
          <p>No applications awaiting follow-up.</p>
        ) : (
          <>
            <p>
              Seven days or more in Applied without contact. Open a role to
              record your latest follow-up.
            </p>
            <div>
              {waiting.map(({ job, days }) => (
                <button key={job._id} onClick={() => edit(job)}>
                  <Logo company={job.company} />
                  <div>
                    <strong>{job.company}</strong>
                    <p>{job.role}</p>
                  </div>
                  <span>{days} days</span>
                  <ArrowRight size={16} />
                </button>
              ))}
            </div>
          </>
        )}
      </section>
      {dialog && (
        <Modal title="Weekly application goal" close={() => show(false)}>
          <form onSubmit={update}>
            <label>
              Applications per week
              <input
                type="number"
                required
                min="1"
                max="100"
                name="goal"
                defaultValue={goal}
              />
            </label>
            <p className="fine">
              Counts applications from Monday through Sunday.
            </p>
            {error && <p role="alert">{error}</p>}
            <footer>
              <button
                type="button"
                className="secondary"
                onClick={() => show(false)}
              >
                Cancel
              </button>
              <button disabled={busy} className="primary">
                Save goal
              </button>
            </footer>
          </form>
        </Modal>
      )}
    </>
  )
}
