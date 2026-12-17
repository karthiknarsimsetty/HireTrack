import express from 'express'
import { rateLimit } from 'express-rate-limit'
import { Resume, Application } from './models.js'
import { z } from 'zod'

export const resumes = express.Router()
const fields = '_id name size createdAt'
const missing = (res) => res.status(404).json({ message: 'Résumé not found.' })
resumes.get('/', async (req, res) => {
  res.json(
    await Resume.find({ owner: req.user.id })
      .select(fields)
      .sort({ createdAt: -1 }),
  )
})
resumes.post(
  '/',
  rateLimit({
    windowMs: 60000,
    limit: 12,
    keyGenerator: (req) => req.user.id,
    message: { message: 'Please wait a minute before uploading again.' },
  }),
  express.raw({ type: 'application/pdf', limit: '2mb', inflate: false }),
  async (req, res) => {
    const content = req.body
    if (
      !Buffer.isBuffer(content) ||
      content.subarray(0, 5).toString() !== '%PDF-' ||
      !content.subarray(-1024).includes(Buffer.from('%%EOF'))
    ) {
      return res.status(400).json({ message: 'Choose a valid PDF file.' })
    }
    const name = z
      .string()
      .trim()
      .min(1)
      .max(120)
      .regex(/^[^\\/\x00-\x1f\x7f]+$/)
      .parse(req.query.name)
    const owner = req.user.id
    if ((await Resume.countDocuments({ owner })) >= 10)
      return res
        .status(409)
        .json({
          message:
            'Your library holds 10 PDFs. Delete a version before adding another.',
        })
    const file = await Resume.create({
      owner,
      name,
      size: content.length,
      content,
      expiresAt: req.user.expiresAt,
    })
    res
      .status(201)
      .json({ _id: file.id, name, size: file.size, createdAt: file.createdAt })
  },
)
resumes.param('id', (req, res, next, id) => {
  if (!/^[a-f0-9]{24}$/.test(id)) return missing(res)
  req.fileFilter = { owner: req.user.id, _id: id }
  next()
})
resumes.get('/:id', async (req, res) => {
  const file = await Resume.findOne(req.fileFilter).select('name +content')
  if (!file) return missing(res)
  const filename = file.name.replace(/\.pdf$/i, '') + '.pdf'
  res.attachment(filename).type('application/pdf').send(file.content)
})
resumes.delete('/:id', async (req, res) => {
  const result = await Resume.deleteOne(req.fileFilter)
  if (!result.deletedCount) return missing(res)
  await Application.updateMany(
    { owner: req.user.id, resumeId: req.params.id },
    { $set: { resumeId: '' }, $inc: { __v: 1 } },
  )
  res.sendStatus(204)
})
