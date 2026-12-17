import { useState } from 'react'
import { ExternalLink, Trash2, History, Pencil } from 'lucide-react'
import { Timeline } from './Timeline'
import { statuses, rounds, dayKey } from '../shared'
import { Select, Modal } from './ui'
import { formFields, errorText, today } from './utils'

function inputTime(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  return dayKey(date) + 'T' + date.toTimeString().slice(0, 5)
}

export function Editor({ item, close, save, remove, confirm, reload, files }) {
  const [timeline, showTimeline] = useState(false)
  const [stale, setStale] = useState(false)
  const [data, set] = useState(() => ({
    ...formFields(item),
    interviewAt: inputTime(item.interviewAt),
  }))
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  const bind = (key) => ({
    name: key,
    value: data[key],
    onChange: (e) => set({ ...data, [key]: e.target.value }),
  })
  const scheduled = data.status === statuses[2]
  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (confirm) await remove(item)
      else {
        if (data.applied > today())
          throw new Error('The applied date cannot be in the future.')
        if (scheduled && inputTime(data.interviewAt) !== data.interviewAt)
          throw new Error('Choose a valid local time.')
        await save(
          {
            ...data,
            interviewAt: scheduled
              ? new Date(data.interviewAt).toISOString()
              : null,
          },
          item._id,
          item.revision,
        )
      }
      close()
    } catch (e) {
      setStale([404, 412].includes(e.response?.status))
      setError(e.isAxiosError ? errorText(e) : e.message)
      setBusy(false)
    }
  }
  const title = confirm
    ? 'Delete application?'
    : item._id
      ? 'Edit application'
      : 'Add application'
  return (
    <Modal
      title={title}
      close={() => {
        if (!busy) close()
      }}
    >
      {item._id && !confirm && (
        <div className="editor-tabs">
          <button aria-pressed={!timeline} onClick={() => showTimeline(false)}>
            <Pencil size={15} />
            Details
          </button>
          <button aria-pressed={timeline} onClick={() => showTimeline(true)}>
            <History size={16} />
            Timeline
          </button>
        </div>
      )}
      {timeline ? (
        <Timeline item={item} close={close} />
      ) : (
        <form onSubmit={submit}>
          {confirm ? (
            <p>
              Delete your application for <b>{item.role}</b> at{' '}
              <b>{item.company}</b>? This also removes its reminders and notes.
              This action is permanent.
            </p>
          ) : (
            <div className="field-grid">
              <label>
                Company
                <input
                  required
                  maxLength={100}
                  placeholder="Company name"
                  {...bind('company')}
                />
              </label>
              <label>
                Job role
                <input
                  required
                  maxLength={120}
                  placeholder="Job title"
                  {...bind('role')}
                />
              </label>
              <label>
                Location
                <input
                  maxLength={100}
                  placeholder="City or remote"
                  {...bind('location')}
                />
              </label>
              <label>
                Date applied
                <input
                  type="date"
                  required
                  max={today()}
                  {...bind('applied')}
                />
              </label>
              <label>
                Status
                <Select {...bind('status')}>
                  {statuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </Select>
              </label>
              <label>
                Next deadline
                <input type="date" min={data.applied} {...bind('deadline')} />
              </label>
              <label>
                Salary range
                <input
                  placeholder="e.g. ₹6–8 LPA"
                  maxLength={100}
                  {...bind('salary')}
                />
              </label>
              <label>
                Last contact
                <input
                  type="date"
                  min={data.applied}
                  max={today()}
                  {...bind('lastContact')}
                />
              </label>
              {scheduled && (
                <>
                  <label>
                    Interview type
                    <Select required {...bind('round')}>
                      <option value="">Choose a round</option>
                      {rounds.map((r) => (
                        <option key={r}>{r}</option>
                      ))}
                    </Select>
                  </label>
                  <label>
                    Interview time (local)
                    <input
                      required
                      type="datetime-local"
                      {...bind('interviewAt')}
                    />
                  </label>
                </>
              )}
              {item.interviewAt && !scheduled && (
                <p className="wide">
                  Saving removes the reminder. The interview details stay in
                  your timeline.
                </p>
              )}
              <label className="wide">
                <span>
                  Job or meeting link{' '}
                  {/^https?:\/\//i.test(data.link) && (
                    <a
                      className="text-link float-right"
                      href={data.link}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open <ExternalLink size={13} className="inline" />
                    </a>
                  )}
                </span>
                <input
                  type="url"
                  pattern="https?://.*"
                  placeholder="https://"
                  maxLength={2048}
                  {...bind('link')}
                />
              </label>
              <label className="wide">
                Résumé used
                <Select {...bind('resumeId')}>
                  <option value="">
                    {files.length
                      ? 'None selected'
                      : 'Upload a PDF on the Résumés page'}
                  </option>
                  {data.resumeId &&
                    !files.some((f) => f._id === data.resumeId) && (
                      <option value={data.resumeId}>
                        Previously linked file
                      </option>
                    )}
                  {files.map((f) => (
                    <option key={f._id} value={f._id}>
                      {f.name}
                    </option>
                  ))}
                </Select>
              </label>
              <details
                className="wide"
                open={data.description ? true : undefined}
              >
                <summary>Job description</summary>
                <textarea
                  aria-label="Job description"
                  placeholder="Responsibilities, qualifications, and requirements…"
                  rows={4}
                  maxLength={5000}
                  {...bind('description')}
                />
              </details>
              <label className="wide">
                Notes & feedback
                <textarea
                  rows={3}
                  maxLength={4000}
                  placeholder="Recruiter details, preparation, feedback…"
                  {...bind('notes')}
                />
              </label>
            </div>
          )}
          {error && (
            <p role="alert">
              {error}{' '}
              {stale && (
                <button type="button" className="text-link" onClick={reload}>
                  Reload latest
                </button>
              )}
            </p>
          )}
          <footer>
            {item._id && !confirm && (
              <button
                type="button"
                aria-label="Delete application"
                className="icon-btn danger mr-auto"
                onClick={() => remove(item, true)}
              >
                <Trash2 size={18} />
              </button>
            )}
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={close}
            >
              Cancel
            </button>
            <button
              className={'primary ' + (confirm ? 'red' : '')}
              disabled={busy || stale}
            >
              {busy
                ? 'Saving…'
                : confirm
                  ? 'Delete'
                  : item._id
                    ? 'Save changes'
                    : 'Add application'}
            </button>
          </footer>
        </form>
      )}
    </Modal>
  )
}
