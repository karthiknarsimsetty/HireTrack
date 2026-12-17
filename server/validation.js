import { z } from 'zod'
import { rounds, statuses } from '../shared.js'

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .email('Enter a valid email address.')
const password = z
  .string()
  .min(8, 'Password must contain at least 8 characters.')
  .refine(
    (p) => Buffer.byteLength(p) <= 72,
    'Password must be at most 72 bytes.',
  )
const required = (label, max) =>
  z
    .string()
    .trim()
    .min(1, label + ' is required.')
    .max(max, label + ' is too long.')
export const login = z.strictObject({ email, password })
export const registration = login.extend({ name: required('Name', 60) })
export const job = z
  .strictObject({
    company: required('Company', 100),
    role: required('Role', 120),
    location: z.string().trim().max(100).default(''),
    status: z.enum(statuses),
    applied: z.iso.date(),
    deadline: z.union([z.iso.date(), z.literal('')]).default(''),
    notes: z.string().trim().max(4000).default(''),
    salary: z.string().trim().max(100).default(''),
    description: z.string().trim().max(5000).default(''),
    resumeId: z
      .union([z.string().regex(/^[a-f0-9]{24}$/), z.literal('')])
      .default(''),
    lastContact: z.union([z.iso.date(), z.literal('')]).default(''),
    link: z
      .union([z.url({ protocol: /^https?$/ }).max(2048), z.literal('')])
      .default(''),
    interviewAt: z.iso.datetime().nullable().default(null),
    round: z.enum([...rounds, '']).default(''),
  })
  .superRefine((value, ctx) => {
    if (value.lastContact && value.lastContact < value.applied) {
      ctx.addIssue({
        code: 'custom',
        message: 'Last contact cannot be before the application date.',
      })
    }
    if (value.deadline && value.deadline < value.applied) {
      ctx.addIssue({
        code: 'custom',
        message: 'The next deadline cannot be before the application date.',
      })
    }
    if (value.status === statuses[2] && (!value.interviewAt || !value.round)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Choose an interview type, date and time.',
      })
    }
  })
  .transform((data) =>
    data.status === statuses[2]
      ? data
      : { ...data, interviewAt: null, round: '' },
  )
