import { useState, useEffect } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  FileText,
  PanelsTopLeft,
  Eye,
  EyeOff,
  Play,
  Check,
  ArrowLeft,
  Sparkles,
  Ellipsis,
} from 'lucide-react'
import { Brand, Logo, Badge } from './ui'
import { api, errorText } from './utils'
import './welcome.css'

const features = [
  [
    PanelsTopLeft,
    'Track every application',
    'Move roles across your board and keep a timeline of every round.',
  ],
  [
    CalendarDays,
    'Plan interviews',
    'See interviews and deadlines together on one calendar.',
  ],
  [
    FileText,
    'Organize résumés',
    'Save PDF versions and link the right one to each application.',
  ],
  [
    ChartNoAxesCombined,
    'Know when to follow up',
    'Spot quiet applications, track offers and set a weekly goal.',
  ],
]
const steps = [
  [
    'Save a role',
    'Add the company, job description, salary range and résumé you used.',
  ],
  [
    'Plan the next step',
    'Record an assessment deadline or choose an interview date and time.',
  ],
  [
    'Review your progress',
    'See which applications led to interviews and where a follow-up could help.',
  ],
]
function ProductArt() {
  return (
    <div className="product-art" aria-hidden="true">
      <div className="orbit"></div>
      <svg
        className="flourish"
        viewBox="0 0 90 74"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
      >
        <path d="M15 63Q-4 14 41 18C67 20 64 45 50 42C32 38 50 1 83 8M69 3L84 8L77 22" />
      </svg>
      <div className="sample-app">
        <div className="sample-title">
          <strong>My applications</strong>
          <Ellipsis size={20} />
        </div>
        {[
          ['Google', 'Product Designer', 2],
          ['Stripe', 'UI Engineer', 0],
          ['Figma', 'UX Designer', 1],
        ].map(([name, role, status]) => (
          <div key={name} className="sample-row">
            <Logo company={name} />
            <div>
              <b>{name}</b>
              <small>{role}</small>
            </div>
            <Badge
              status={
                ['Applied', 'Online Assessment', 'Interview Scheduled'][status]
              }
            />
          </div>
        ))}
      </div>
      <div className="float-card meeting">
        <span>
          <CalendarDays />
        </span>
        <div>
          <b>Interview tomorrow</b>
          <small>Google · 10:00 AM</small>
        </div>
      </div>
      <div className="float-card win">
        <span>
          <Check strokeWidth={3} />
        </span>
        <b>Offer received!</b>
        <Sparkles size={20} color="#f4a428" />
      </div>
    </div>
  )
}
function Access({ mode, submit, busy, error, demo }) {
  const register = mode === 'register',
    [show, toggle] = useState(false)
  return (
    <div className="access-grid wrap">
      <div className="access-side">
        <h2>
          Every opportunity,
          <br />
          <em>in one place.</em>
        </h2>
        <ProductArt />
      </div>
      <div className="access-box">
        <a href="#home" className="back">
          <ArrowLeft size={15} />
          Back to home
        </a>
        <h1>{register ? 'Create your account' : 'Welcome back'}</h1>
        <p>
          {register
            ? 'Start your own job search workspace.'
            : 'Sign in to continue your job search.'}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit(mode, Object.fromEntries(new FormData(e.currentTarget)))
          }}
        >
          {register && (
            <label>
              Full name
              <input
                name="name"
                required
                autoComplete="name"
                placeholder="Your name"
                maxLength={60}
              />
            </label>
          )}
          <label>
            Email address
            <input
              type="email"
              name="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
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
                onClick={() => toggle(!show)}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </label>
          {error && <div role="alert">{error}</div>}
          <button className="primary" disabled={busy}>
            {busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}
            <ArrowRight size={17} />
          </button>
        </form>
        <p>
          {register ? 'Already have an account?' : 'New to HireTrack?'}{' '}
          <a href={register ? '#login' : '#register'} className="text-link">
            {register ? 'Sign in' : 'Create an account'}
          </a>
        </p>
        {demo && (
          <button
            className="secondary"
            disabled={busy}
            onClick={() => submit('demo')}
          >
            <Play size={15} />
            Try demo
          </button>
        )}
      </div>
    </div>
  )
}

export function Welcome({ demo, enter }) {
  const [mode, set] = useState(location.hash.slice(1))
  const [busy, lock] = useState(false),
    [error, fail] = useState('')
  useEffect(() => {
    document.documentElement.classList.remove('dark')
    const change = () => {
      const target = location.hash.slice(1)
      set(target)
      fail('')
      if (!['features', 'how'].includes(target)) window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  async function submit(
    action,
    body = { offset: new Date().getTimezoneOffset() },
  ) {
    lock(true)
    fail('')
    try {
      const { data } = await api.post('/auth/' + action, body)
      location.hash = 'dashboard'
      window.scrollTo(0, 0)
      enter(data)
    } catch (e) {
      fail(errorText(e))
    } finally {
      lock(false)
    }
  }
  const auth = ['login', 'register'].includes(mode)
  return (
    <div className="welcome">
      <div className="welcome-bar wrap">
        <Brand home />
        {!auth && (
          <div className="welcome-links">
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
          </div>
        )}
        {!auth && (
          <div className="welcome-login">
            <a href="#login">Sign in</a>
            <a href="#register" className="primary">
              Get started <ArrowUpRight size={16} />
            </a>
          </div>
        )}
      </div>
      {auth ? (
        <Access key={mode} {...{ mode, submit, busy, error, demo }} />
      ) : (
        <>
          <main className="hero wrap">
            <div className="hero-copy">
              <div className="eyebrow">
                <span />
                Job application tracker
              </div>
              <h1>
                Your job search,
                <br />
                <em>organized.</em>
              </h1>
              <p>
                Track applications, prepare for interviews and know when to
                follow up. All in one place.
              </p>
              <div className="hero-actions">
                <a href="#register" className="primary">
                  Get started free <ArrowRight size={18} />
                </a>
                {demo && (
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() => submit('demo')}
                  >
                    <Play fill="currentColor" size={14} />
                    {busy ? 'Opening…' : 'Try demo'}
                  </button>
                )}
              </div>
              {error && <div role="alert">{error}</div>}
            </div>
            <ProductArt />
          </main>
          <section id="features" className="wrap benefits">
            {features.map(([Icon, title, desc]) => (
              <article key={title}>
                <span>
                  <Icon size={22} />
                </span>
                <h2>{title}</h2>
                <p>{desc}</p>
              </article>
            ))}
          </section>
          <section id="how" className="wrap how">
            <h2>How it works</h2>
            <div>
              {steps.map(([title, desc], i) => (
                <article key={title}>
                  <span>0{i + 1}</span>
                  <h3>{title}</h3>
                  <p>{desc}</p>
                </article>
              ))}
            </div>
          </section>
          <div className="welcome-foot wrap">
            <Brand home />
            <a className="text-link" href="#register">
              Create an account →
            </a>
          </div>
        </>
      )}
    </div>
  )
}
