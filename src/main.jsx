import { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './style.css'
import './responsive.css'
import { statuses } from '../shared'
import { api, errorText, upcoming } from './utils'
import { remindersFor } from './reminders'
import { Topbar, pages, currentPage } from './Topbar'
import { Plus, CheckCircle2 } from 'lucide-react'
import { useApplications } from './useApplications'
import { Brand, Empty } from './ui'
import { Editor, Auth } from './Forms'
import { JobsTable, Applications } from './Applications'
import { Appointments } from './Appointments'
const Insights = lazy(() => import('./Insights'))

function Workspace({ user, leave }) {
  const [page, setPage] = useState(currentPage),
    [filter, setFilter] = useState('')
  const { jobs, error, dialog, toast, open, edit, load, exit, save, remove } =
    useApplications(leave)
  const [now, tick] = useState(Date.now)
  useEffect(() => {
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
  function showStatus(value) {
    setFilter(value)
    location.hash = 'applications'
  }
  const interviews = upcoming(jobs || [], now)
  const past = (jobs || [])
    .filter((j) => j.interviewAt && Date.parse(j.interviewAt) < now)
    .sort((a, b) => b.interviewAt.localeCompare(a.interviewAt))
  const reminders = remindersFor(jobs || [], now)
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
          reload={() => {
            open(null)
            load()
          }}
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
