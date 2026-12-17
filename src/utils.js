import axios from 'axios'
import { dayKey, shiftDay } from '../shared'
export const api = axios.create({ baseURL: '/api', timeout: 15000 })
export const errorText = (e) =>
  e.response?.data?.message || 'Could not reach HireTrack. Please try again.'
export const today = () => dayKey(new Date())
export const dateLabel = (value, year = false) =>
  new Date(value + 'T12:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(year ? { year: 'numeric' } : {}),
  })
export const timeLabel = (value) =>
  new Date(value).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })
export function when(value) {
  const day = dayKey(new Date(value))
  return day === today()
    ? 'Today'
    : day === shiftDay(today(), 1)
      ? 'Tomorrow'
      : dateLabel(day, day.slice(0, 4) !== today().slice(0, 4))
}
export const upcoming = (jobs, now) =>
  jobs
    .filter((j) => j.interviewAt && Date.parse(j.interviewAt) >= now)
    .sort((a, b) => a.interviewAt.localeCompare(b.interviewAt))
export function formFields(job = {}) {
  const {
    company = '',
    role = '',
    location = '',
    applied = today(),
    status = 'Applied',
    notes = '',
    salary = '',
    description = '',
    resumeId = '',
    lastContact = '',
    deadline = '',
    link = '',
    round = '',
    interviewAt = null,
  } = job
  return {
    company,
    role,
    location,
    applied,
    status,
    notes,
    salary,
    description,
    resumeId,
    lastContact,
    deadline,
    link,
    round,
    interviewAt,
  }
}
export function exportCsv(jobs) {
  const cols = Object.keys(formFields())
  const escape = (value) => {
    let text = String(value ?? '')
    if (/^\s*[=+@-]/.test(text)) text = "'" + text
    return '"' + text.replaceAll('"', '""') + '"'
  }
  const lines = [cols, ...jobs.map((j) => cols.map((k) => j[k]))].map((row) =>
    row.map(escape).join(','),
  )
  const url = URL.createObjectURL(
    new Blob(['\ufeff' + lines.join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'hiretrack-' + today() + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
