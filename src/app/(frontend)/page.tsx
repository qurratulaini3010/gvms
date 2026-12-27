import config from '@payload-config'
import { getPayload } from 'payload'
import { staffAuth } from '@/lib/app-auth'
import { localDay } from '@/lib/gvms'
import Dashboard from './Dashboard'
import { Login } from './Portal'

export default async function HomePage() {
  const user = await staffAuth.currentUser()
  if (!user) return <Login />

  const payload = await getPayload({ config })
  const access = { user, overrideAccess: false as const, pagination: false as const }
  const [bookings, guides, visitors] = await Promise.all([
    payload.find({ collection: 'bookings', ...access, depth: 0, sort: ['dateOfVisit', 'timeOfVisit'],
      select: { bookingReference: true, groupName: true, bookerFullName: true, email: true, phone: true, dateOfVisit: true,
        timeOfVisit: true, durationMinutes: true, studentCount: true, teacherGuardianCount: true, guidedTour: true,
        guidedTourLanguage: true, programs: true, bimp: true, notes: true, status: true, guide: true, createdAt: true, updatedAt: true } }),
    payload.find({ collection: 'guides', ...access, depth: 0, sort: 'name', select: { name: true, active: true } }),
    payload.find({ collection: 'visitor-records', ...access, depth: 0, sort: 'fullName', select: { fullName: true, booking: true, visitorType: true, attendanceStatus: true } }),
  ])
  const now = new Date()
  return <Dashboard name={user.name || user.email} seenAt={user.alertsSeenAt ?? ''} now={now.toISOString()} today={localDay(now)}
    bookings={bookings.docs} guides={guides.docs} visitors={visitors.docs} />
}
