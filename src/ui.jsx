import { useRef, useEffect, useState } from 'react'
import { ArrowRight, X, Inbox, ChevronDown } from 'lucide-react'
import icons from './icons.json'
import { statuses } from '../shared'

export function Brand({ home = false }) {
  return (
    <a className="brand" href={home ? '#home' : '#dashboard'}>
      <img width="36" height="36" src="/mark.svg" alt="" />
      HireTrack
    </a>
  )
}
export function Logo({ company }) {
  const key = company.trim().toLowerCase()
  let picture
  if (key === 'google')
    picture = (
      <svg viewBox="0 0 24 24">
        <path
          fill="#4285f4"
          d="M23.5 12.3q0-1.2-.23-2.3H12v4.5h6.46a5.55 5.55 0 0 1-2.4 3.6v3h3.9c2.29-2.1 3.54-5.2 3.54-8.8"
        />
        <path
          fill="#34a853"
          d="M12 24c3.24 0 5.96-1.08 7.96-2.9l-3.9-3a7.27 7.27 0 0 1-10.9-3.8H1.15v3.1A12 12 0 0 0 12 24"
        />
        <path
          fill="#fbbc05"
          d="M5.16 14.3a7.1 7.1 0 0 1 0-4.6V6.6H1.15a12 12 0 0 0 0 10.8z"
        />
        <path
          fill="#ea4335"
          d="M12 4.7c1.8 0 3.4.6 4.68 1.84l3.5-3.45A12 12 0 0 0 1.15 6.6l4 3.1A7.2 7.2 0 0 1 12 4.7"
        />
      </svg>
    )
  else if (key === 'figma')
    picture = (
      <svg viewBox="0 0 24 24">
        <path fill="#f24e1e" d="M12 0H8a4 4 0 0 0 0 8h4z" />
        <path fill="#ff7262" d="M12 0h4a4 4 0 0 1 0 8h-4z" />
        <path fill="#a259ff" d="M12 8H8a4 4 0 0 0 0 8h4z" />
        <circle fill="#1abcfe" cx="16" cy="12" r="4" />
        <path fill="#0acf83" d="M12 16H8a4 4 0 1 0 4 4z" />
      </svg>
    )
  else if (key === 'microsoft')
    picture = (
      <svg viewBox="0 0 21 21">
        {['#f25022', '#7fba00', '#00a4ef', '#ffb900'].map((c, i) => (
          <rect
            key={c}
            fill={c}
            x={(i % 2) * 11}
            y={i > 1 ? 11 : 0}
            width="10"
            height="10"
          />
        ))}
      </svg>
    )
  else if (Object.hasOwn(icons, key))
    picture = (
      <svg viewBox="0 0 24 24">
        <path
          fill={key === 'stripe' ? 'white' : icons[key][0]}
          d={icons[key][1]}
        />
      </svg>
    )
  return (
    <span
      aria-hidden="true"
      className={
        'logo ' + (key === 'stripe' ? 'stripe' : !picture ? 'initials' : '')
      }
    >
      {picture || company[0]?.toUpperCase()}
    </span>
  )
}
export function Badge({ status }) {
  return (
    <span className={'badge s' + statuses.indexOf(status)}>
      <i />
      {status}
    </span>
  )
}
export function ViewAll({ page }) {
  return (
    <a className="view" href={'#' + page}>
      View all <ArrowRight size={15} />
    </a>
  )
}
export function Empty({ title, children }) {
  return (
    <div className="empty">
      <Inbox size={26} />
      <strong>{title}</strong>
      {children}
    </div>
  )
}
export function Select({ children, ...props }) {
  return (
    <span className="select">
      <select {...props}>{children}</select>
      <ChevronDown size={15} />
    </span>
  )
}
export function Popup({
  label,
  trigger,
  children,
  className = '',
  active = false,
}) {
  const [open, set] = useState(false),
    ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const outside = (e) => {
      if (!ref.current?.contains(e.target)) set(false)
    }
    const key = (e) => {
      if (e.key === 'Escape') {
        set(false)
        ref.current?.firstChild.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', key)
    }
  }, [open])
  return (
    <div className={'popup ' + className} ref={ref}>
      <button
        className={'icon-btn ' + (active ? 'notify' : '')}
        aria-label={label}
        title={label}
        aria-expanded={open}
        onClick={() => set(!open)}
      >
        {trigger}
      </button>
      {open && (
        <div className="popover" onClick={() => set(false)}>
          {children}
        </div>
      )}
    </div>
  )
}
export function Modal({ title, children, close }) {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      aria-label={title}
    >
      <header>
        <h2>{title}</h2>
        <button className="icon-btn" onClick={close} aria-label="Close">
          <X size={21} />
        </button>
      </header>
      {children}
    </dialog>
  )
}
