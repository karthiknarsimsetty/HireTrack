import mongoose from 'mongoose'
import { statuses, rounds } from '../shared.js'

const user = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, select: false },
    demo: { type: Boolean, default: false },
    expiresAt: { type: Date, expires: 0 },
  },
  { timestamps: true },
)
const milestone = new mongoose.Schema(
  {
    status: { type: String, required: true, enum: statuses },
    round: { type: String, enum: [...rounds, ''], default: '' },
    interviewAt: { type: Date, default: null },
    at: { type: Date, required: true },
  },
  { _id: false },
)
const application = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    company: { type: String, required: true, trim: true, maxLength: 100 },
    role: { type: String, required: true, trim: true, maxLength: 120 },
    location: { type: String, default: '' },
    applied: { type: String, required: true },
    status: { type: String, required: true, enum: statuses },
    interviewAt: {
      type: Date,
      default: null,
      required: function () {
        return this.status === statuses[2]
      },
    },
    round: { type: String, enum: [...rounds, ''], default: '' },
    deadline: { type: String, default: '' },
    link: { type: String, default: '' },
    notes: { type: String, default: '' },
    history: [milestone],
    expiresAt: { type: Date, expires: 0 },
  },
  { timestamps: true },
)
application.index({ owner: 1, applied: -1, _id: -1 })
export const User = mongoose.model('User', user)
export const Application = mongoose.model('Application', application)
export const Revocation = mongoose.model(
  'Revocation',
  new mongoose.Schema({
    _id: String,
    expiresAt: { type: Date, expires: 0, required: true },
  }),
)
