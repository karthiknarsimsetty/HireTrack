import { useState, useEffect } from 'react'
import { api, errorText } from './utils'
export function useApplications(leave) {
  const [jobs, setJobs] = useState(null),
    [error, setError] = useState('')
  const [dialog, open] = useState(null),
    [toast, message] = useState('')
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
  async function save(payload, id, revision) {
    try {
      const url = '/applications'
      const { data } = await (id
        ? api.put(url + '/' + id, payload, {
            headers: { 'If-Match': '"' + revision + '"' },
          })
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
      await api.delete('/applications/' + item._id, {
        data: {},
        headers: { 'If-Match': '"' + item.revision + '"' },
      })
      setJobs((old) => old.filter((j) => j._id !== item._id))
      message('Application deleted')
    } catch (e) {
      if (e.response?.status === 401) report(e)
      throw e
    }
  }
  return { jobs, error, dialog, toast, open, edit, load, exit, save, remove }
}
