import config from '@payload-config'
import { getPayload } from 'payload'
import { attendance, bimpOptions, localDay, programmes, shiftDay, visitorTypes } from './src/lib/gvms'

const BOOKINGS = 100 // change this for more or less
const payload = await getPayload({ config })
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]
const num = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1))

let staff = (await payload.find({ overrideAccess: true, collection: 'users', where: { email: { equals: 'staff@test.com' } } })).docs[0]
staff ??= await payload.create({ overrideAccess: true, collection: 'users', data: { email: 'staff@test.com', password: 'Staff12345!', role: 'staff', name: 'Demo Staff' } })
const user = { ...staff, collection: 'users' as const }

const guides = []
for (const name of ['Aisyah Rahman', 'Daniel Lim', 'Priya Nair', 'Hafiz Ismail', 'Mei Ling Tan']) {
  const found = (await payload.find({ overrideAccess: true, collection: 'guides', where: { name: { equals: name } } })).docs[0]
  guides.push(found ?? (await payload.create({ overrideAccess: true, collection: 'guides', data: { name } })))
}

const first = ['Ahmad', 'Siti', 'Wei', 'Kavitha', 'Nurul', 'Jason', 'Farah', 'Arjun']
const last = ['Abdullah', 'Tan', 'Kumar', 'Ismail', 'Wong', 'Hassan']
const person = () => `${pick(first)} ${pick(last)}`
const schools = ['SMK Seksyen 7', 'SK Taman Melati', 'SMK Bukit Jelutong', 'SK Bandar Baru', 'Kolej Vokasional Klang', 'SMK Subang Jaya']

for (let i = 1; i <= BOOKINGS; i++) {
  const day = shiftDay(localDay(), num(-90, 60))
  const past = day < localDay()
  const status = past ? pick(['completed', 'completed', 'cancelled'] as const) : pick(['pending', 'confirmed', 'confirmed'] as const)
  const booking = await payload.create({
    collection: 'bookings',
    user,
    data: {
      // past dates are blocked on create, so start in the future and move it after
      dateOfVisit: past ? shiftDay(localDay(), 1) : day,
      groupName: `${pick(schools)} (Group ${i})`,
      bookerFullName: person(),
      email: `teacher${i}@example.com`,
      phone: `012-${num(1000000, 9999999)}`,
      timeOfVisit: pick(['09:00', '10:30', '12:00', '14:00', '15:30']),
      durationMinutes: pick([60, 90]),
      studentCount: num(15, 60),
      teacherGuardianCount: num(1, 6),
      guidedTour: true,
      guidedTourLanguage: pick(['English', 'Bahasa Melayu'] as const),
      programs: [pick(programmes)],
      bimp: pick(bimpOptions),
      status,
      guide: status === 'pending' ? null : pick(guides).id,
    } as any,
  })
  if (past) await payload.update({ overrideAccess: true, collection: 'bookings', id: booking.id, user, data: { dateOfVisit: `${day}T00:00:00.000Z` } })
  for (let v = 0; v < 3; v++) {
    await payload.create({ overrideAccess: true, collection: 'visitor-records', data: {
      fullName: person(), booking: booking.id, visitorType: pick(visitorTypes),
      attendanceStatus: status === 'completed' ? pick(['Checked in', 'Absent'] as const) : attendance[0],
    } })
  }
}
console.log(`Done: ${BOOKINGS} bookings added.`)
process.exit(0)
