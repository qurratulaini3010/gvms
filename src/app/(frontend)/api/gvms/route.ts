import config from '@payload-config'
import { APIError, getPayload } from 'payload'
import { staffAuth } from '@/lib/app-auth'
import { attendance, bimpOptions, isDay, isTime, localDay, mins, programmes, statuses, visitorTypes } from '@/lib/gvms'

const response = (data: object, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
const fail = (error: string, status = 400) => response({ error }, status)
const text = (v: unknown, max: number, min = 0) => typeof v === 'string' && v.trim().length >= min && v.trim().length <= max ? v.trim() : null
const int = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max
const emailOK = (v: string | null): v is string => v !== null && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
const select = <T extends string>(values: readonly T[], input: unknown) => values.find(v => v === input)

export async function POST(req: Request) {
  if (!req.headers.get('content-type')?.startsWith('application/json') || req.headers.get('sec-fetch-site') === 'cross-site') return fail('invalid')
  let input: Record<string, unknown>
  try {
    const body = await req.text()
    if (body.length > 16000) return fail('invalid', 413)
    input = JSON.parse(body)
    if (!input || typeof input !== 'object' || Array.isArray(input)) return fail('invalid')
  } catch { return fail('invalid') }

  const action = input.action
  if (action === 'login') {
    const email = text(input.email, 254)
    const password = typeof input.password === 'string' && input.password.length <= 1024 ? input.password : ''
    if (!emailOK(email) || !password) return fail('credentials', 401)
    try {
      return await staffAuth.login(email.toLowerCase(), password) ? response({ ok: true }) : fail('credentials', 401)
    } catch (error) {
      if (error instanceof APIError && error.status < 500) return fail('credentials', 401)
      return fail('unavailable', 503)
    }
  }
  if (action === 'logout') {
    try { await staffAuth.logout() } catch { /* The browser session is still cleared. */ }
    return response({ ok: true })
  }
  try {
    const user = await staffAuth.currentUser()
    if (action !== 'request' && !user) return fail('unauthorized', 401)
    const payload = await getPayload({ config })
    const access = { overrideAccess: false as const, user: user ?? undefined }
    if (action === 'request') {
      const groupName = text(input.groupName, 180, 2)
      const bookerFullName = text(input.bookerFullName, 120, 2)
      const email = text(input.email, 254)
      const phone = text(input.phone, 30, 7)
      const day = text(input.day, 10, 10)
      const timeOfVisit = text(input.time, 5, 5)
      const durationMinutes = input.duration
      const studentCount = input.students
      const teacherGuardianCount = input.guardians
      const guidedTour = input.guided
      const guidedTourLanguage = select(['English', 'Bahasa Melayu'] as const, input.language)
      const program = select(programmes, input.program)
      const bimp = select(bimpOptions, input.bimp)
      const notes = text(input.notes ?? '', 2000)
      if (!groupName || !bookerFullName || !emailOK(email) || !phone || !/^[+()\d -]+$/.test(phone) || phone.replace(/\D/g, '').length < 7 ||
        !day || !isDay(day) || !timeOfVisit || !isTime(timeOfVisit) || typeof durationMinutes !== 'number' || !int(durationMinutes, 15, 240) ||
        typeof studentCount !== 'number' || !int(studentCount, 1, 10000) || typeof teacherGuardianCount !== 'number' || !int(teacherGuardianCount, 0, 10000) ||
        typeof guidedTour !== 'boolean' || (guidedTour && !guidedTourLanguage) || notes === null || (input.program && !program) || !bimp) return fail('invalid')
      if (day < localDay()) return fail('pastDate')
      if (mins(timeOfVisit) + durationMinutes > 1440) return fail('invalidSchedule')
      const booking = await payload.create({
        collection: 'bookings', ...access, context: { gvmsIntake: true }, depth: 0,
        data: { bookingReference: '', groupName, bookerFullName, email: email.toLowerCase(), phone, dateOfVisit: `${day}T00:00:00.000Z`,
          timeOfVisit, durationMinutes, studentCount, teacherGuardianCount, guidedTour, guidedTourLanguage: guidedTour ? guidedTourLanguage : null,
          programs: program ? [program] : [], bimp, notes, status: 'pending' },
      })
      return response({ reference: booking.bookingReference }, 201)
    }
    if (!user) return fail('unauthorized', 401)
    if (action === 'edit') {
      const id = text(input.id, 160, 1)
      const status = select(statuses, input.status)
      const guide = input.guide === '' ? null : text(input.guide, 160, 1)
      const day = text(input.day, 10, 10)
      const timeOfVisit = text(input.time, 5, 5)
      if (!id || !status || (guide === null && input.guide !== '') || !day || !isDay(day) || !timeOfVisit || !isTime(timeOfVisit)) return fail('invalid')
      await payload.update({ collection: 'bookings', id, ...access, depth: 0, data: { status, guide: guide === null ? null : Number(guide), dateOfVisit: `${day}T00:00:00.000Z`, timeOfVisit } })
      return response({ ok: true })
    }
    if (action === 'seen') {
      const seen = text(input.through, 40, 1)
      const timestamp = seen ? Date.parse(seen) : NaN
      if (!Number.isFinite(timestamp) || timestamp > Date.now()) return fail('invalid')
      if (!user.alertsSeenAt || Date.parse(user.alertsSeenAt) < timestamp) {
        await payload.update({ collection: 'users', id: user.id, ...access, context: { gvmsSeen: true }, depth: 0, data: { alertsSeenAt: new Date(timestamp).toISOString() } })
      }
      return response({ ok: true })
    }
    if (action === 'visitor') {
      const fullName = text(input.name, 120, 2)
      const booking = text(input.booking, 160, 1)
      const visitorType = select(visitorTypes, input.type)
      const attendanceStatus = select(attendance, input.attendance)
      if (!fullName || !booking || !visitorType || !attendanceStatus) return fail('invalid')
      await payload.create({ collection: 'visitor-records', ...access, depth: 0, data: { fullName, booking: Number(booking), visitorType, attendanceStatus } })
      return response({ ok: true })
    }
    return fail('invalid')
  } catch (error) {
    if (error instanceof APIError && error.status < 500) {
      return fail(['invalidSchedule', 'pastDate', 'invalidGuide'].includes(error.message) ? error.message : 'invalid', error.status)
    }
    return fail('unavailable', 503)
  }
}
