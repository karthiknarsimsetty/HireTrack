import { useState } from 'react'
import {
  Ellipsis,
  Pencil,
  Trash2,
  CalendarPlus,
  Search,
  Download,
  Columns3,
  List,
  GripVertical,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { statuses } from '../shared'
import { Badge, Logo, ViewAll, Empty, Popup, Select } from './ui'
import { dateLabel, formFields, exportCsv } from './utils'

export function JobsTable({
  jobs,
  edit,
  remove,
  recent = false,
  deadlines = false,
}) {
  return (
    <section className="panel applications">
      {recent && (
        <header>
          <h2>Recent applications</h2>
          <ViewAll page="applications" />
        </header>
      )}
      {!jobs.length ? (
        <Empty
          title={recent ? 'No applications yet' : 'No matching applications'}
        >
          {recent
            ? 'Add your first application to get started.'
            : 'Try another search or add an application.'}
        </Empty>
      ) : (
        <table>
          <thead>
            <tr>
              {[
                'Company',
                'Job role',
                'Location',
                deadlines ? 'Next deadline' : 'Date applied',
                'Status',
                '',
              ].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => (
              <tr key={job._id}>
                <td>
                  <button className="company" onClick={() => edit(job)}>
                    <Logo company={job.company} />
                    <span>{job.company}</span>
                  </button>
                </td>
                <td>{job.role}</td>
                <td>{job.location || '—'}</td>
                <td>
                  {deadlines
                    ? job.deadline
                      ? dateLabel(job.deadline, true)
                      : '—'
                    : dateLabel(job.applied, true)}
                </td>
                <td>
                  <Badge status={job.status} />
                </td>
                <td>
                  <Popup
                    label={'Actions for ' + job.company}
                    trigger={<Ellipsis size={20} />}
                  >
                    <button onClick={() => edit(job)}>
                      <Pencil />
                      Edit application
                    </button>
                    <button
                      onClick={() => edit({ ...job, status: statuses[2] })}
                    >
                      <CalendarPlus />
                      {job.interviewAt ? 'Reschedule' : 'Schedule interview'}
                    </button>
                    <button
                      className="danger"
                      onClick={() => remove(job, true)}
                    >
                      <Trash2 />
                      Delete
                    </button>
                  </Popup>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
function Board({ jobs, save, edit }) {
  const [over, hover] = useState('')
  function drop(event, status) {
    event.preventDefault()
    hover('')
    const job = jobs.find(
      (j) => j._id === event.dataTransfer.getData('text/plain'),
    )
    if (!job || job.status === status) return
    const moved = { ...job, status }
    if (status === statuses[2]) edit(moved)
    else if (job.interviewAt) edit(moved)
    else save(formFields(moved), job._id, job.revision).catch(() => {})
  }
  return (
    <div className="board">
      {statuses.map((status) => {
        const group = jobs.filter((j) => j.status === status)
        return (
          <section
            key={status}
            className={over === status ? 'over' : ''}
            onDragOver={(e) => {
              e.preventDefault()
              hover(status)
            }}
            onDrop={(e) => drop(e, status)}
          >
            <header>
              <Badge status={status} />
              <b>{group.length}</b>
            </header>
            {group.map((j) => (
              <button
                key={j._id}
                className="panel"
                draggable
                onDragStart={(e) => e.dataTransfer.setData('text/plain', j._id)}
                onDragEnd={() => hover('')}
                onClick={() => edit(j)}
              >
                <span className="flex items-center gap-2">
                  <Logo company={j.company} />
                  {j.company}
                  <GripVertical className="ml-auto shrink-0" size={15} />
                </span>
                <p>{j.role}</p>
                <small>{dateLabel(j.applied, true)}</small>
              </button>
            ))}
          </section>
        )
      })}
    </div>
  )
}
export function Applications({ jobs, edit, remove, save, initial }) {
  const [search, query] = useState(''),
    [status, filter] = useState(initial),
    [sort, order] = useState('Newest first'),
    [board, toggle] = useState(false),
    [page, go] = useState(0)
  const found = jobs.filter(
    (j) =>
      (!status || j.status === status) &&
      [j.company, j.role, j.location, j.notes, j.salary, j.description]
        .join(' ')
        .toLowerCase()
        .includes(search.toLowerCase().trim()),
  )
  if (sort === 'Oldest first') found.reverse()
  if (sort === 'Company A–Z')
    found.sort((a, b) => a.company.localeCompare(b.company))
  if (sort === 'Deadline')
    found.sort((a, b) => (a.deadline || 'z').localeCompare(b.deadline || 'z'))
  const pages = Math.ceil(found.length / 10),
    current = Math.min(page, Math.max(0, pages - 1))
  return (
    <>
      <div className="tools">
        <div className="search">
          <Search size={17} />
          <input
            aria-label="Search applications"
            type="search"
            placeholder="Search applications…"
            value={search}
            onChange={(e) => {
              query(e.target.value)
              go(0)
            }}
          />
        </div>
        <Select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => {
            filter(e.target.value)
            go(0)
          }}
        >
          <option value="">All statuses</option>
          {statuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
        <Select
          aria-label="Sort applications"
          value={sort}
          onChange={(e) => {
            order(e.target.value)
            go(0)
          }}
        >
          {['Newest first', 'Oldest first', 'Company A–Z', 'Deadline'].map(
            (s) => (
              <option key={s}>{s}</option>
            ),
          )}
        </Select>
        <button
          className="secondary"
          disabled={!found.length}
          onClick={() => exportCsv(found)}
        >
          <Download size={16} />
          Export CSV
        </button>
        <button className="secondary" onClick={() => toggle(!board)}>
          {board ? <List size={16} /> : <Columns3 size={16} />}
          {board ? 'List' : 'Board'}
        </button>
      </div>
      {board ? (
        <Board jobs={found} save={save} edit={edit} />
      ) : (
        <JobsTable
          jobs={found.slice(current * 10, current * 10 + 10)}
          deadlines={sort === 'Deadline'}
          edit={edit}
          remove={remove}
        />
      )}
      <div className="pagination">
        {found.length} {found.length === 1 ? 'application' : 'applications'}
        {!board && pages > 1 && (
          <>
            <button
              className="icon-btn ml-auto"
              disabled={!current}
              aria-label="Previous page"
              onClick={() => go(current - 1)}
            >
              <ChevronLeft size={17} />
            </button>
            {current + 1} / {pages}
            <button
              className="icon-btn"
              disabled={current + 1 >= pages}
              aria-label="Next page"
              onClick={() => go(current + 1)}
            >
              <ChevronRight size={17} />
            </button>
          </>
        )}
      </div>
    </>
  )
}
