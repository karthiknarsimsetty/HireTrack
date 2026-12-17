import { useState } from 'react'
import {
  ExternalLink,
  Trash2,
  Eye,
  EyeOff,
  History,
  Pencil,
} from 'lucide-react'
import { Timeline } from './Timeline'
import { statuses, rounds, dayKey } from '../shared'
import { Brand, Select, Modal } from './ui'
import { formFields, errorText, api, today } from './utils'

export function Auth({ demo, enter, initial }) {
  const [register, toggle] = useState(initial === 'register')
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [show, setShow] = useState(false)
  async function submit(mode, data) {
    setError('')
    setBusy(true)
    try {
      enter((await api.post('/auth/' + mode, data)).data)
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <main className="auth">
      <div className="panel">
        <Brand />
        <h1>{register ? 'Create your account' : 'Welcome back'}</h1>
        <p>
          {register
            ? 'Start tracking your job search in one place.'
            : 'Sign in to your HireTrack workspace.'}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit(
              register ? 'register' : 'login',
              Object.fromEntries(new FormData(e.currentTarget)),
            )
          }}
        >
          {register && (
            <label>
              Full name
              <input name="name" required maxLength="60" autoComplete="name" />
            </label>
          )}
          <label>
            Email address
            <input type="email" name="email" required autoComplete="email" />
          </label>
          <label>
            Password
            <span className="password">
              <input
                type={show ? 'text' : 'password'}
                name="password"
                required
                minLength={8}
                autoComplete={register ? 'new-password' : 'current-password'}
                placeholder="At least 8 characters"
              />
              <button
                type="button"
                aria-label={show ? 'Hide password' : 'Show password'}
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </label>
          {error && <p role="alert">{error}</p>}
          <button disabled={busy} className="primary">
            {register ? 'Create account' : 'Sign in'}
          </button>
        </form>
        <p>
          {register ? 'Already have an account?' : 'New to HireTrack?'}{' '}
          <button
            className="text-link"
            onClick={() => {
              toggle(!register)
              setError('')
            }}
          >
            {register ? 'Sign in' : 'Create an account'}
          </button>
        </p>
        {demo && (
          <button
            className="secondary w-full mt-5"
            disabled={busy}
            onClick={() =>
              submit('demo', { offset: new Date().getTimezoneOffset() })
            }
          >
            Try a sample workspace
          </button>
        )}
      </div>
    </main>
  )
}

function inputTime(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  return dayKey(date) + 'T' + date.toTimeString().slice(0, 5)
}

export function Editor({ item, close, save, remove, confirm, reload }) {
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
