import { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  LayoutDashboard,
  BriefcaseBusiness,
  CalendarDays,
  ChartNoAxesCombined,
  Moon,
  Sun,
  Bell,
  ChevronDown,
  Plus,
  LogOut,
  UserPlus,
  Clock3,
  CheckCircle2,
} from 'lucide-react'
import '@fontsource-variable/inter'
import './style.css'
import './responsive.css'
import { statuses, shiftDay } from '../shared'
import {
  api,
  errorText,
  upcoming,
  when,
  timeLabel,
  today,
  dateLabel,
} from './utils'
import { Brand, Popup, Empty } from './ui'
import { Editor, Auth } from './Forms'
import { JobsTable, Applications } from './Applications'
import { Appointments } from './Appointments'
const Insights = lazy(() => import('./Insights'))

const pages = {
  dashboard: ['Dashboard', LayoutDashboard],
  applications: ['Applications', BriefcaseBusiness],
  interviews: ['Interviews', CalendarDays],
  analytics: ['Analytics', ChartNoAxesCombined],
}
const currentPage = () =>
  Object.hasOwn(pages, location.hash.slice(1))
    ? location.hash.slice(1)
    : 'dashboard'
function Topbar({ user, page, reminders, edit, exit, reset }) {
  const [dark, theme] = useState(localStorage.theme === 'dark')
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.theme = dark ? 'dark' : 'light'
  }, [dark])
  return (
    <div className="top">
      <div className="wrap toolbar">
        <Brand />
        <nav>
          {Object.entries(pages).map(([key, [label, Icon]]) => (
            <a
              href={'#' + key}
              onClick={reset}
              aria-current={key === page ? 'page' : undefined}
              key={key}
            >
              <Icon size={18} />
              {label}
            </a>
          ))}
        </nav>
        <div className="user-tools">
          <button
            className="icon-btn"
            aria-label={dark ? 'Light mode' : 'Dark mode'}
            onClick={() => theme(!dark)}
          >
            {dark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <Popup
            label="Reminders"
            className="reminders"
            active={!!reminders.length}
            trigger={<Bell size={20} />}
          >
            <h3>Next 7 days</h3>
            {!reminders.length && <p>No upcoming reminders.</p>}
            {reminders.map(({ job, text }, i) => (
              <button key={i} onClick={() => edit(job)}>
                <Clock3 />
                <span>
                  <b>{job.company}</b>
                  <small>{text}</small>
                </span>
              </button>
            ))}
          </Popup>
          <span className="separator" />
          <Popup
            label="Account"
            className="account"
            trigger={
              <>
                <span className="avatar">
                  {user.name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((s) => s[0])
                    .join('')
                    .toUpperCase()}
                </span>
                <ChevronDown size={15} />
              </>
            }
          >
            <h3>{user.name}</h3>
            <p>
              {user.demo
                ? 'Sample workspace · expires in 24 hours'
                : user.email}
            </p>
            {user.demo && (
              <button onClick={() => exit('register')}>
                <UserPlus />
                Create account
              </button>
            )}
            <button onClick={() => exit('login')}>
              <LogOut />
              {user.demo ? 'Sign in' : 'Sign out'}
            </button>
          </Popup>
        </div>
      </div>
    </div>
  )
}

function Workspace({ user, leave }) {
  const [page, setPage] = useState(currentPage),
    [filter, setFilter] = useState(''),
    [jobs, setJobs] = useState(null),
    [error, setError] = useState('')
  const [dialog, open] = useState(null),
    [toast, message] = useState(''),
    [now, tick] = useState(Date.now)
  const edit = (item = {}) => open({ item })
  const report = (e) => {
    if (e.response?.status === 401) leave('login')
    else setError(errorText(e))
  }
  const load = async () => {
    setError('')
    try {
      setJobs((await api.get('/applications')).data)
    } catch (e) {
      report(e)
    }
  }
  useEffect(() => {
    load()
    const change = () => {
      setPage(currentPage())
      open(null)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    const timer = setInterval(() => tick(Date.now()), 30000)
    return () => {
      window.removeEventListener('hashchange', change)
      clearInterval(timer)
    }
  }, [])
  useEffect(() => {
    if (toast) {
      const id = setTimeout(() => message(''), 2600)
      return () => clearTimeout(id)
    }
  }, [toast])
  async function exit(mode) {
    try {
      await api.post('/auth/logout', {})
      leave(mode)
    } catch (e) {
      report(e)
    }
  }
  async function save(payload, id) {
    try {
      const url = '/applications'
      const { data } = await (id
        ? api.put(url + '/' + id, payload)
        : api.post(url, payload))
      setJobs((old) =>
        [data, ...old.filter((j) => j._id !== id)].sort(
          (a, b) =>
            b.applied.localeCompare(a.applied) || b._id.localeCompare(a._id),
        ),
      )
      setError('')
      message(id ? 'Application updated' : 'Application added')
    } catch (e) {
      if (!dialog || e.response?.status === 401) report(e)
      throw e
    }
  }
  async function remove(item, confirm = false) {
    if (confirm) {
      open({ item, confirm })
      return
    }
    try {
      await api.delete('/applications/' + item._id, { data: {} })
      setJobs((old) => old.filter((j) => j._id !== item._id))
      message('Application deleted')
    } catch (e) {
      if (e.response?.status === 401) report(e)
      throw e
    }
  }
  function showStatus(value) {
    setFilter(value)
    location.hash = 'applications'
  }
  const interviews = upcoming(jobs || [], now)
  const past = (jobs || [])
    .filter((j) => j.interviewAt && Date.parse(j.interviewAt) < now)
    .sort((a, b) => b.interviewAt.localeCompare(a.interviewAt))
  const reminders = interviews
    .filter((j) => Date.parse(j.interviewAt) < now + 7 * 86400000)
    .map((job) => ({
      job,
      text: when(job.interviewAt) + ' · ' + timeLabel(job.interviewAt),
    }))
  for (const job of jobs || [])
    if (
      job.deadline &&
      job.deadline >= today() &&
      job.deadline <= shiftDay(today(), 6) &&
      !statuses.slice(3).includes(job.status)
    )
      reminders.push({ job, text: 'Deadline · ' + dateLabel(job.deadline) })
  const sub = {
    dashboard: 'Here’s an overview of your job search.',
    applications: 'Manage your applications and track their progress.',
    interviews: 'Plan your interviews and review past appointments.',
    analytics: 'Explore your application activity and outcomes.',
  }
  return (
    <>
      <Topbar
        {...{ user, page, reminders, edit, exit }}
        reset={() => setFilter('')}
      />
      <main className="wrap">
        <div className="title">
          <div>
            <h1>{pages[page][0]}</h1>
            <p>{sub[page]}</p>
          </div>
          <button
            disabled={!jobs}
            className="primary"
            onClick={() =>
              edit(page === 'interviews' ? { status: statuses[2] } : {})
            }
          >
            <Plus size={19} />
            {page === 'interviews' ? 'New interview' : 'Add application'}
          </button>
        </div>
        {error && (
          <div role="alert">
            {error}{' '}
            <button className="text-link" onClick={load}>
              Reload
            </button>
          </div>
        )}
        {!jobs && !error && <p>Loading applications…</p>}
        {jobs && (
          <>
            {['dashboard', 'analytics'].includes(page) && (
              <>
                <Suspense fallback={<p>Loading charts…</p>}>
                  <Insights jobs={jobs} filter={showStatus}>
                    {page === 'dashboard' ? (
                      <Appointments list={interviews} edit={edit} compact />
                    ) : null}
                  </Insights>
                </Suspense>
                {page === 'dashboard' ? (
                  <JobsTable
                    recent
                    jobs={jobs.slice(0, 5)}
                    edit={edit}
                    remove={remove}
                  />
                ) : (
                  <p className="fine">
                    Offers are applications marked Selected. Each card counts
                    applications in that status today. Weekly totals use the
                    date applied over the last seven days.
                  </p>
                )}
              </>
            )}
            {page === 'applications' && (
              <Applications
                key={filter}
                initial={filter}
                {...{ jobs, edit, remove, save }}
              />
            )}
            {page === 'interviews' && (
              <>
                <div className="interviews">
                  <Appointments list={interviews} edit={edit} />
                  <section className="panel schedule">
                    <header>
                      <h2>Schedule an existing application</h2>
                    </header>
                    {jobs.some((j) =>
                      statuses.slice(0, 2).includes(j.status),
                    ) ? (
                      <div className="available">
                        {jobs
                          .filter((j) =>
                            statuses.slice(0, 2).includes(j.status),
                          )
                          .map((j) => (
                            <button
                              key={j._id}
                              className="appointment"
                              onClick={() =>
                                edit({ ...j, status: statuses[2] })
                              }
                            >
                              <div className="min-w-0 flex-1">
                                <strong>{j.company}</strong>
                                <span>{j.role}</span>
                              </div>
                              <Plus size={18} />
                            </button>
                          ))}
                      </div>
                    ) : (
                      <Empty title="No applications awaiting interviews" />
                    )}
                  </section>
                </div>
                {!!past.length && (
                  <Appointments
                    list={past}
                    edit={edit}
                    title="Past interviews"
                  />
                )}
              </>
            )}
          </>
        )}
        {user.demo && (
          <p className="fine">
            You’re exploring sample data.{' '}
            <button className="text-link" onClick={() => exit('register')}>
              Create an account
            </button>{' '}
            or{' '}
            <button className="text-link" onClick={() => exit('login')}>
              sign in
            </button>{' '}
            to track your own applications.
          </p>
        )}
      </main>
      {dialog && (
        <Editor
          key={String(dialog.confirm)}
          {...dialog}
          close={() => open(null)}
          save={save}
          remove={remove}
        />
      )}
      {toast && (
        <div role="status" className="toast">
          <CheckCircle2 size={18} />
          {toast}
        </div>
      )}
    </>
  )
}
function App() {
  const [user, enter] = useState(undefined),
    [mode, setMode] = useState('login'),
    [demo, setDemo] = useState(false),
    [error, fail] = useState('')
  async function boot() {
    fail('')
    try {
      const { data } = await api.get('/config')
      setDemo(data.demo)
      if (data.hasSession) enter((await api.get('/auth/me')).data)
      else if (data.demo && !localStorage.visited) {
        const sample = await api.post('/auth/demo', {
          offset: new Date().getTimezoneOffset(),
        })
        localStorage.visited = '1'
        enter(sample.data)
      } else enter(null)
    } catch (e) {
      if (e.response?.status === 401) enter(null)
      else fail(errorText(e))
    }
  }
  useEffect(() => {
    boot()
  }, [])
  function leave(next) {
    setMode(next)
    enter(null)
    location.hash = 'dashboard'
  }
  if (error)
    return (
      <div className="auth">
        <div className="panel">
          <p role="alert">{error}</p>
          <button className="secondary" onClick={boot}>
            Try again
          </button>
        </div>
      </div>
    )
  if (user === undefined)
    return (
      <div className="auth">
        <Brand />
      </div>
    )
  return user ? (
    <Workspace user={user} leave={leave} />
  ) : (
    <Auth demo={demo} enter={enter} initial={mode} />
  )
}
createRoot(document.getElementById('root')).render(<App />)
