import { useState } from 'react'
import {
  FileText,
  Download,
  Trash2,
  UploadCloud,
  ShieldCheck,
} from 'lucide-react'
import { api, dateLabel, errorText } from './utils'
import { dayKey } from '../shared'
import { Modal } from './ui'

export function Resumes({ files, setFiles, jobs, reload, edit, demo }) {
  const [busy, setBusy] = useState(false),
    [error, fail] = useState(''),
    [pending, confirm] = useState(null)
  const [drag, hover] = useState(false)
  async function upload(file) {
    if (!file || busy) return
    fail('')
    if (!/\.pdf$/i.test(file.name) || file.size > 2097152 || !file.size) {
      fail('Choose a PDF file up to 2 MB.')
      return
    }
    setBusy(true)
    try {
      const { data } = await api.post('/resumes', file, {
        headers: { 'Content-Type': 'application/pdf' },
        params: { name: file.name },
      })
      setFiles((list) => [data, ...list])
    } catch (e) {
      fail(errorText(e))
    } finally {
      setBusy(false)
    }
  }
  async function remove() {
    setBusy(true)
    fail('')
    try {
      await api.delete('/resumes/' + pending._id, { data: {} })
      setFiles((list) => list.filter((r) => r._id !== pending._id))
      await reload()
    } catch (e) {
      fail(errorText(e))
    } finally {
      setBusy(false)
      confirm(null)
    }
  }
  return (
    <div className="library">
      <section className="panel upload">
        <label
          className={drag ? 'drag' : ''}
          onDragOver={(e) => {
            e.preventDefault()
            hover(true)
          }}
          onDragLeave={() => hover(false)}
          onDrop={(e) => {
            e.preventDefault()
            hover(false)
            upload(e.dataTransfer.files[0])
          }}
        >
          <UploadCloud size={34} />
          <strong>{busy ? 'Working…' : 'Drop your résumé here'}</strong>
          <span>PDF · Up to 2 MB per file</span>
          <span className="primary">Choose PDF</span>
          <input
            className="sr-only"
            disabled={busy}
            type="file"
            accept=".pdf,application/pdf"
            aria-label="Upload résumé"
            onChange={(e) => {
              upload(e.target.files[0])
              e.target.value = ''
            }}
          />
        </label>
        <p>
          <ShieldCheck size={18} />
          {demo
            ? 'Demo files expire with this workspace. Use a sample PDF.'
            : 'Only your account can access these files in HireTrack.'}
        </p>
        {error && <div role="alert">{error}</div>}
      </section>
      <section className="panel file-list">
        <header>
          <h2>Saved résumés</h2>
          <small>{files.length} / 10</small>
        </header>
        {!files.length && (
          <div className="empty">
            <FileText size={28} />
            <strong>No résumés yet</strong>Upload a version, then choose it when
            you edit an application.
          </div>
        )}
        {files.map((file) => {
          const linked = jobs.filter((job) => job.resumeId === file._id)
          return (
            <article key={file._id}>
              <div className="file-row">
                <span>
                  <FileText size={22} />
                </span>
                <div>
                  <strong>{file.name}</strong>
                  <p>
                    {dateLabel(dayKey(new Date(file.createdAt)), true)} ·{' '}
                    {Math.ceil(file.size / 1024)} KB · {linked.length} linked
                  </p>
                </div>
                <a
                  className="icon-btn"
                  aria-label={'Download ' + file.name}
                  href={'/api/resumes/' + file._id}
                  download
                >
                  <Download size={18} />
                </a>
                <button
                  className="icon-btn danger"
                  aria-label={'Delete ' + file.name}
                  onClick={() => confirm(file)}
                  disabled={busy}
                >
                  <Trash2 size={17} />
                </button>
              </div>
              {!!linked.length && (
                <div className="linked">
                  {linked.map((job) => (
                    <button key={job._id} onClick={() => edit(job)}>
                      {job.company} · {job.role}
                    </button>
                  ))}
                </div>
              )}
            </article>
          )
        })}
      </section>
      {pending && (
        <Modal
          title="Delete résumé?"
          close={() => {
            if (!busy) confirm(null)
          }}
        >
          <div className="file-confirm">
            <p>
              This permanently removes <b>{pending.name}</b> and unlinks it from
              your applications. The applications stay in your tracker.
            </p>
            <footer>
              <button
                className="secondary"
                disabled={busy}
                onClick={() => confirm(null)}
              >
                Cancel
              </button>
              <button className="primary red" disabled={busy} onClick={remove}>
                Delete PDF
              </button>
            </footer>
          </div>
        </Modal>
      )}
    </div>
  )
}
