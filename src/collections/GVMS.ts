import { APIError, type Access, type CollectionConfig, type FieldAccess } from 'payload'
import { randomUUID } from 'node:crypto'
import { attendance, bimpOptions, isDay, isTime, localDay, mins, programmes, statuses, visitorTypes } from '../lib/gvms'

const cms: Access = ({ req }) => req.user?.collection === 'admins'
const isStaff = (user: { collection?: string; role?: string } | null | undefined) => user?.collection === 'users' && user.role === 'staff'
const staff: Access = ({ req }) => isStaff(req.user)
const staffOrCms: Access = ({ req }) => isStaff(req.user) || req.user?.collection === 'admins'
const ownAccount: Access = ({ req }) => req.user?.collection === 'admins' || (req.user && isStaff(req.user) ? { id: { equals: req.user.id } } : false)
const workflowAccess: FieldAccess = ({ req }) => isStaff(req.user) || req.user?.collection === 'admins'
const workflow = { create: workflowAccess, update: workflowAccess }
const deny = () => false
const integer = (min: number, max: number) => (n: number | null | undefined) => (typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max) || `Enter a whole number from ${min} to ${max}.`
const options = <T extends string>(values: readonly T[]) => [...values]
const group = 'GVMS'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'GVMS staff account', plural: 'GVMS staff accounts' },
  admin: { group, useAsTitle: 'email' },
  auth: { useSessions: true, tokenExpiration: 28800, maxLoginAttempts: 5, lockTime: 15 * 60 * 1000 },
  access: { admin: deny, create: cms, read: ownAccount, delete: cms,
    update: ({ req }) => req.user?.collection === 'admins' || (req.user && isStaff(req.user) && req.context.gvmsSeen === true ? { id: { equals: req.user.id } } : false),
  },
  fields: [
    { name: 'name', type: 'text', maxLength: 120 },
    { name: 'role', type: 'select', required: true, defaultValue: 'staff', options: ['staff', 'disabled'] },
    { name: 'alertsSeenAt', type: 'date', admin: { readOnly: true }, access: { update: ({ req }) => req.user?.collection === 'admins' || (isStaff(req.user) && req.context.gvmsSeen === true) } },
  ],
}

export const Guides: CollectionConfig = {
  slug: 'guides', admin: { group, useAsTitle: 'name' },
  access: { read: staffOrCms, create: cms, update: cms, delete: deny },
  fields: [
    { name: 'name', type: 'text', required: true, minLength: 2, maxLength: 120, unique: true },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
}

export const Bookings: CollectionConfig = {
  slug: 'bookings',
  admin: { group, useAsTitle: 'groupName', defaultColumns: ['bookingReference', 'groupName', 'dateOfVisit', 'status'] },
  access: { read: staff, update: staff, delete: deny, create: ({ req }) => isStaff(req.user) || req.context.gvmsIntake === true },
  fields: [
    { name: 'bookingReference', type: 'text', required: true, unique: true, access: { create: deny, update: deny } },
    { name: 'groupName', type: 'text', required: true, minLength: 2, maxLength: 180 },
    { name: 'bookerFullName', type: 'text', required: true, minLength: 2, maxLength: 120 },
    { name: 'email', type: 'email', required: true },
    { name: 'phone', type: 'text', required: true, maxLength: 30, validate: (value: unknown) => (typeof value === 'string' && /^[+()\d -]{7,30}$/.test(value) && value.replace(/\D/g, '').length >= 7) || 'Enter a valid phone number.' },
    { name: 'dateOfVisit', type: 'date', required: true, index: true, admin: { date: { pickerAppearance: 'dayOnly' } } },
    { name: 'timeOfVisit', type: 'text', required: true, validate: (value: unknown) => (typeof value === 'string' && isTime(value)) || 'Choose a valid visit time.' },
    { name: 'durationMinutes', type: 'number', required: true, defaultValue: 60, validate: integer(15, 240) },
    { name: 'studentCount', type: 'number', required: true, validate: integer(1, 10000) },
    { name: 'teacherGuardianCount', type: 'number', required: true, defaultValue: 0, validate: integer(0, 10000) },
    { name: 'guidedTour', type: 'checkbox', defaultValue: true },
    { name: 'guidedTourLanguage', type: 'select', options: ['English', 'Bahasa Melayu'] },
    { name: 'programs', type: 'select', hasMany: true, options: options(programmes) },
    { name: 'bimp', type: 'select', options: options(bimpOptions), defaultValue: 'None' },
    { name: 'notes', type: 'textarea', maxLength: 2000 },
    { name: 'status', type: 'select', required: true, defaultValue: 'pending', index: true, options: options(statuses), access: workflow },
    { name: 'guide', type: 'relationship', relationTo: 'guides', index: true, maxDepth: 1, access: workflow, filterOptions: { active: { equals: true } } },
  ],
  hooks: {
    beforeValidate: [({ data, operation, originalDoc }) => {
      if (!data) return data
      if (operation === 'create') {
        data.bookingReference = `GVMS-${randomUUID().slice(0, 8).toUpperCase()}`
      } else {
        data.bookingReference = originalDoc?.bookingReference
      }
      const date = String(data.dateOfVisit ?? originalDoc?.dateOfVisit ?? '').slice(0, 10)
      const time = data.timeOfVisit ?? originalDoc?.timeOfVisit
      const duration = data.durationMinutes ?? originalDoc?.durationMinutes ?? 60
      if (!isDay(date) || !isTime(time ?? '') || mins(time) + duration > 1440) throw new APIError('invalidSchedule', 400)
      if (operation === 'create' && date < localDay()) throw new APIError('pastDate', 400)
      if (data.dateOfVisit) data.dateOfVisit = `${date}T00:00:00.000Z`
      return data
    }],
    beforeChange: [async ({ data, originalDoc, req, operation }) => {
      if (!req.user && req.context.gvmsIntake === true) {
        data.status = 'pending'
        data.guide = null
      }
      if (data.guide != null && (operation === 'create' || data.guide !== originalDoc?.guide)) {
        const guide = await req.payload.findByID({ collection: 'guides', id: data.guide, depth: 0, overrideAccess: false, req, user: req.user ?? undefined, disableErrors: true })
        if (!guide?.active || !(data.guidedTour ?? originalDoc?.guidedTour)) throw new APIError('invalidGuide', 400)
      }
      if (data.guidedTour === false) {
        data.guide = null
        data.guidedTourLanguage = null
      }
      return data
    }],
  },
}

export const VisitorRecords: CollectionConfig = {
  slug: 'visitor-records', admin: { group, useAsTitle: 'fullName' },
  access: { create: staff, read: staff, update: staff, delete: deny },
  fields: [
    { name: 'fullName', type: 'text', required: true, minLength: 2, maxLength: 120 },
    { name: 'booking', type: 'relationship', relationTo: 'bookings', required: true, index: true, maxDepth: 1 },
    { name: 'visitorType', type: 'select', required: true, options: options(visitorTypes) },
    { name: 'attendanceStatus', type: 'select', required: true, options: options(attendance), defaultValue: 'Expected' },
  ],
}
