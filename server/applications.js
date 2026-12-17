import { Router } from 'express'
import { Application, Resume } from './models.js'
import { job } from './validation.js'

export const applications = Router()
function snapshot({ status, interviewAt, round }, at = new Date()) {
  return { status, interviewAt: interviewAt || null, round: round || '', at }
}
function milestones(record) {
  // Older records have no timeline. Preserve the last known state without inventing earlier steps.
  return record.history.length
    ? record.history
    : [snapshot(record, record.updatedAt)]
}
function publicRecord(record) {
  const { owner, expiresAt, __v, ...fields } = record.toObject()
  return { ...fields, revision: __v, history: milestones(record) }
}
function sendRecord(res, record, status = 200) {
  res
    .set('ETag', '"' + record.__v + '"')
    .status(status)
    .json(publicRecord(record))
}
const missing = (res) =>
  res.status(404).json({ message: 'Application not found.' })
const conflict = (res) =>
  res.status(412).json({
    message:
      'This application changed in another tab. Copy any unsaved notes, then reload the latest version.',
  })

applications.get('/', async (req, res) => {
  const records = await Application.find({ owner: req.user.id }).sort({
    applied: -1,
    _id: -1,
  })
  res.json(records.map(publicRecord))
})
async function validateFields(req, res, next) {
  const fields = job.parse(req.body)
  if (
    fields.resumeId &&
    !(await Resume.exists({ _id: fields.resumeId, owner: req.user.id }))
  ) {
    return res
      .status(400)
      .json({ message: 'Choose an available résumé from your library.' })
  }
  req.fields = fields
  next()
}
applications.post('/', validateFields, async (req, res) => {
  const fields = req.fields
  const record = await Application.create({
    ...fields,
    history: [snapshot(fields)],
    owner: req.user.id,
    expiresAt: req.user.expiresAt,
  })
  sendRecord(res, record, 201)
})

applications.param('id', async (req, res, next, id) => {
  if (!/^[a-f0-9]{24}$/i.test(id)) return missing(res)
  const filter = { owner: req.user.id, _id: id }
  const record = await Application.findOne(filter)
  if (!record) return missing(res)
  req.record = record
  if (['PUT', 'DELETE'].includes(req.method)) {
    const match = req.get('If-Match')
    if (!match)
      return res
        .status(428)
        .json({ message: 'Send the current application revision in If-Match.' })
    if (match !== '"' + record.__v + '"') return conflict(res)
    // Also check the revision at write time in case another request wins the race.
    req.versionFilter = { ...filter, __v: record.__v }
  }
  next()
})
applications.get('/:id', (req, res) => sendRecord(res, req.record))
applications.put('/:id', validateFields, async (req, res) => {
  const fields = req.fields
  const history = milestones(req.record)
  const last = history.at(-1)
  const changed =
    last.status !== fields.status ||
    last.round !== fields.round ||
    (last.interviewAt?.toISOString() ?? null) !== fields.interviewAt
  if (changed) history.push(snapshot(fields))
  const record = await Application.findOneAndUpdate(
    req.versionFilter,
    { $set: { ...fields, history }, $inc: { __v: 1 } },
    { returnDocument: 'after', runValidators: true },
  )
  if (!record) return conflict(res)
  sendRecord(res, record)
})
applications.delete('/:id', async (req, res) => {
  const result = await Application.deleteOne(req.versionFilter)
  if (!result.deletedCount) return conflict(res)
  res.sendStatus(204)
})
