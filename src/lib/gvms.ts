export const statuses = ['pending', 'confirmed', 'completed', 'cancelled'] as const
export type Status = typeof statuses[number]
export type ID = string | number
export type Lang = 'en' | 'ms'
export type GuideOption = { id: ID; name: string; active?: boolean | null }
export type Visit = {
  id: ID; bookingReference: string; groupName: string; bookerFullName: string;
  phone: string; email: string; dateOfVisit: string; timeOfVisit: string;
  durationMinutes: number; studentCount: number; teacherGuardianCount: number;
  status: Status; guidedTour?: boolean | null; guidedTourLanguage?: string | null;
  programs?: string[] | null; bimp?: string | null; notes?: string | null;
  guide?: ID | GuideOption | null; createdAt: string; updatedAt: string;
}
export type Visitor = { id: ID; fullName: string; booking: ID | { id: ID; groupName: string }; visitorType: string; attendanceStatus: string }
export const programmes = ['Museum Highlights Tour', 'Art Detective Workshop', 'Heritage Discovery', 'Curator Conversation', 'Creative Studio Lab'] as const
export const bimpOptions = ['None', 'BIMP: Seeing Stories', 'BIMP: Material Worlds', 'BIMP: Future Makers'] as const
export const visitorTypes = ['Student', 'Teacher / Guardian', 'Group coordinator', 'Other'] as const
export const attendance = ['Expected', 'Checked in', 'Absent'] as const
export const RATE = 10
export const timeZone = 'Asia/Kuala_Lumpur'
export const localeFor = (lang: Lang) => lang === 'ms' ? 'ms-MY' : 'en-MY'
export const localDay = (date = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
export const dayOf = (b: Visit) => b.dateOfVisit.slice(0, 10)
export const isDay = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value
export const isTime = (value: string) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)
export const mins = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5))
export const shiftDay = (day: string, by: number) => new Date(Date.parse(day) + by * 86400000).toISOString().slice(0, 10)
export const formatDate = (day: string, lang: Lang, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(localeFor(lang), { ...options, timeZone }).format(new Date(day))
export const money = (amount: number, lang: Lang) => new Intl.NumberFormat(localeFor(lang), { style: 'currency', currency: 'MYR', maximumFractionDigits: 0 }).format(amount)
export const number = (amount: number, lang: Lang) => new Intl.NumberFormat(localeFor(lang)).format(amount)
export const idOf = (resource: Visit['guide']) => resource && typeof resource === 'object' ? resource.id : resource
export const billable = (b: Visit) => b.status === 'confirmed' || b.status === 'completed'
export const people = (b: Visit) => b.studentCount + b.teacherGuardianCount
export const compareVisits = (a: Visit, b: Visit) => `${dayOf(a)} ${a.timeOfVisit}`.localeCompare(`${dayOf(b)} ${b.timeOfVisit}`)
export function report(bookings: Visit[], month: string) {
  const rows = bookings.filter(b => billable(b) && dayOf(b).slice(0, 7) === month).sort(compareVisits)
  const students = rows.reduce((sum, b) => sum + b.studentCount, 0)
  return { rows, students, visitors: rows.reduce((sum, b) => sum + people(b), 0), total: students * RATE }
}
export type Alert = { key: string; kind: 'pending' | 'guide' | 'time' | 'upcoming' | 'status'; date: string; ids: ID[]; groups: string; visitDate: string; status?: Status }
export function liveAlerts(bookings: Visit[], today: string): Alert[] {
  const active = bookings.filter(b => (b.status === 'pending' || b.status === 'confirmed') && dayOf(b) >= today).sort(compareVisits)
  const alerts: Alert[] = bookings.filter(b => b.status === 'pending').map(b => ({
    key: `pending:${b.id}`, kind: 'pending', date: b.createdAt, ids: [b.id], groups: b.groupName, visitDate: dayOf(b),
  }))
  const until = shiftDay(today, 2)
  for (const [i, b] of active.entries()) {
    const day = dayOf(b)
    if (b.status === 'confirmed' && day <= until) {
      const leadTime = Date.parse(`${shiftDay(day, -2)}T00:00:00+08:00`)
      const date = new Date(Math.max(leadTime, Date.parse(b.updatedAt))).toISOString()
      alerts.push({ key: `upcoming:${b.id}:${day}`, kind: 'upcoming', date, ids: [b.id], groups: b.groupName, visitDate: day })
    }
    for (let j = i + 1; j < active.length; j++) {
      const other = active[j]
      if (dayOf(other) !== day || mins(other.timeOfVisit) >= mins(b.timeOfVisit) + b.durationMinutes) break
      const kind = idOf(b.guide) != null && idOf(b.guide) === idOf(other.guide) ? 'guide' : 'time'
      const date = b.updatedAt > other.updatedAt ? b.updatedAt : other.updatedAt
      alerts.push({ key: `${kind}:${b.id}:${other.id}`, kind, date, ids: [b.id, other.id], groups: `${b.groupName} / ${other.groupName}`, visitDate: day })
    }
  }
  for (const b of bookings) if (b.status !== 'pending') alerts.push({ key: `status:${b.id}`, kind: 'status', date: b.updatedAt, ids: [b.id], groups: b.groupName, visitDate: dayOf(b), status: b.status })
  return alerts.sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
}
