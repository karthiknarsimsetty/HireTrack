import { useState, useEffect } from 'react'
import { Brand, Popup } from './ui'
import {
  LayoutDashboard,
  BriefcaseBusiness,
  CalendarDays,
  ChartNoAxesCombined,
  Moon,
  Sun,
  Bell,
  ChevronDown,
  LogOut,
  UserPlus,
  Clock3,
} from 'lucide-react'
export const pages = {
  dashboard: ['Dashboard', LayoutDashboard],
  applications: ['Applications', BriefcaseBusiness],
  interviews: ['Interviews', CalendarDays],
  analytics: ['Analytics', ChartNoAxesCombined],
}
export const currentPage = () =>
  Object.hasOwn(pages, location.hash.slice(1))
    ? location.hash.slice(1)
    : 'dashboard'
export function Topbar({ user, page, reminders, edit, exit, reset }) {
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
            <h3>
              {reminders.some((r) => r.overdue)
                ? 'Overdue & next 7 days'
                : 'Next 7 days'}
            </h3>
            {!reminders.length && <p>No upcoming reminders.</p>}
            {reminders.map(({ job, text, overdue }, i) => (
              <button key={i} onClick={() => edit(job)}>
                <Clock3 />
                <span>
                  <b>{job.company}</b> · {job.role}
                  <small className={overdue ? 'danger' : ''}>{text}</small>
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
