'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { attendance, billable, compareVisits, dayOf, formatDate, idOf, liveAlerts, money, number, people, report, shiftDay, statuses, visitorTypes, RATE, type Alert, type GuideOption, type ID, type Lang, type Visit, type Visitor } from '@/lib/gvms'
import { BookingForm, Brand, control, errorText, eyebrow, Field, Icon, LanguageSwitch, MuseumImage, primary, secondary, send, type T, useLanguage } from './Portal'

const nav = [
  ['overview', 'grid', 'Overview', 'Gambaran keseluruhan'],
  ['bookings', 'booking', 'Bookings', 'Tempahan'],
  ['visitors', 'users', 'Visitors', 'Pelawat'],
  ['calendar', 'calendar', 'Calendar', 'Kalendar'],
  ['alerts', 'bell', 'Notifications', 'Pemberitahuan'],
  ['reports', 'report', 'Reports', 'Laporan'],
] as const
type View = typeof nav[number][0]
const descriptions: Record<View, [string, string]> = {
  overview: ['Here’s what’s happening across group visits today.', 'Ringkasan lawatan berkumpulan hari ini.'],
  bookings: ['Review requests and manage visit details, statuses and guides.', 'Semak permohonan dan urus butiran lawatan, status dan pemandu.'],
  visitors: ['View group visitors and record their attendance.', 'Lihat pelawat berkumpulan dan rekod kehadiran mereka.'],
  calendar: ['Browse the schedule and review overlapping visits.', 'Semak jadual dan lawatan yang bertindih.'],
  alerts: ['Live updates for requests, upcoming visits and schedule conflicts.', 'Maklumat semasa tentang permohonan, lawatan akan datang dan pertindihan jadual.'],
  reports: ['Monthly totals for confirmed and completed visits only.', 'Jumlah bulanan untuk lawatan yang disahkan dan selesai sahaja.'],
}
const panel = 'min-w-0 rounded-md border border-line bg-panel'
const iconButton = 'inline-grid size-11 shrink-0 place-items-center rounded-md border border-line bg-panel text-ink hover:bg-paper'
const fullDate = (day: string, lang: Lang) => formatDate(day, lang, { day: 'numeric', month: 'short', year: 'numeric' })
const nameOf = (guide: Visit['guide'], guides: GuideOption[]) => guides.find(item => item.id === idOf(guide))?.name
const statusLabel = (status: string, t: T) => ({
  pending: t('Pending', 'Menunggu'), confirmed: t('Confirmed', 'Disahkan'),
  completed: t('Completed', 'Selesai'), cancelled: t('Cancelled', 'Dibatalkan'),
  Expected: t('Expected', 'Dijangka'), 'Checked in': t('Checked in', 'Telah hadir'), Absent: t('Absent', 'Tidak hadir'),
})[status] || status
const visitorLabel = (type: string, t: T) => ({
  Student: t('Student', 'Pelajar'), 'Teacher / Guardian': t('Teacher / Guardian', 'Guru / penjaga'),
  'Group coordinator': t('Group coordinator', 'Penyelaras kumpulan'), Other: t('Other', 'Lain-lain'),
})[type] || type
function StatusBadge({ value, t }: { value: string; t: T }) {
  const color = ['confirmed', 'completed', 'Checked in'].includes(value) ? 'bg-[#e7ede4] text-[#35543b]' : ['pending', 'Expected'].includes(value) ? 'bg-[#f6ebda] text-[#744318]' : 'bg-[#f2e4e5] text-[#752733]'
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${color}`}><span aria-hidden="true" className="size-1.5 rounded-full bg-current" />{statusLabel(value, t)}</span>
}
function Heading({ title, note, action }: { title: string; note?: string; action?: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-5"><div><h2 className="font-serif text-2xl">{title}</h2>{note && <p className="mt-1 text-sm text-muted">{note}</p>}</div>{action}</div>
}
function Empty({ icon = 'calendar', children }: { icon?: 'calendar' | 'booking' | 'bell' | 'users'; children: ReactNode }) {
  return <div className="grid justify-items-center gap-3 px-5 py-10 text-center text-sm text-muted"><span className="grid size-11 place-items-center rounded-full border border-line bg-paper text-wine"><Icon name={icon} /></span>{children}</div>
}
function Cards({ metrics }: { metrics: [string, string, string, keyof typeof metricIcons][] }) {
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(([label, value, note, icon]) => <div key={label} className={`${panel} px-5 py-4`}>
    <div className="flex items-start justify-between gap-2"><p className="text-sm font-semibold text-muted">{label}</p><span className="text-wine"><Icon name={metricIcons[icon]} size={17} /></span></div>
    <p className="mt-2 font-serif text-[34px] leading-tight tracking-[-.04em]">{value}</p><p className="mt-2 text-sm text-muted">{note}</p>
  </div>)}</div>
}
const metricIcons = { visits: 'calendar', guests: 'users', pending: 'clock', income: 'report' } as const
function VisitList({ bookings, choose, t, lang, dated = false }: { bookings: Visit[]; choose: (id: ID) => void; t: T; lang: Lang; dated?: boolean }) {
  if (!bookings.length) return <Empty icon="booking">{t('No visits to show.', 'Tiada lawatan untuk dipaparkan.')}</Empty>
  return <ul>{bookings.map(visit => <li className="border-b border-line last:border-0" key={visit.id}>
    <button className="grid min-h-18 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 text-left hover:bg-[#f1ebe3] sm:px-5" onClick={() => choose(visit.id)}>
      <span className="grid gap-1 text-sm font-bold tabular-nums">{visit.timeOfVisit}<span className="text-sm font-normal text-muted">{dated ? formatDate(dayOf(visit), lang, { day: 'numeric', month: 'short' }) : `${visit.durationMinutes} ${t('min', 'minit')}`}</span></span>
      <span className="min-w-0"><span className="block break-words text-sm font-bold">{visit.groupName}</span><span className="mt-1 block text-sm text-muted">{number(people(visit), lang)} {t('visitors', 'pelawat')} · {visit.guidedTour ? t('Guided', 'Berpandu') : t('Self-guided', 'Kendiri')}</span></span>
      <span className="flex flex-wrap items-center justify-end gap-2"><StatusBadge value={visit.status} t={t} /><span className="hidden text-muted sm:block"><Icon name="next" size={14} /></span></span>
    </button>
  </li>)}</ul>
}
function AlertList({ items, seenAt, choose, t, lang }: { items: Alert[]; seenAt: string; choose: (id: ID) => void; t: T; lang: Lang }) {
  const titles = { pending: t('Booking awaiting approval', 'Tempahan menunggu kelulusan'), guide: t('Guide double-booked', 'Pertindihan tugas pemandu'), time: t('Overlapping visit times', 'Waktu lawatan bertindih'), upcoming: t('Upcoming confirmed visit', 'Lawatan disahkan akan datang'), status: t('Booking status updated', 'Status tempahan dikemas kini') }
  if (!items.length) return <Empty icon="bell">{t('No alerts right now.', 'Tiada makluman buat masa ini.')}</Empty>
  return <ul>{items.map(a => <li className="border-b border-line last:border-0" key={a.key}>
    <div className="flex items-start gap-3 px-4 py-3.5 sm:px-5">
      <span className={`mt-2 size-2 shrink-0 rounded-full ${Date.parse(a.date) > (Date.parse(seenAt) || 0) ? 'bg-wine' : 'bg-[#96887a]'}`} />
      <div className="min-w-0 flex-1"><p className="text-sm font-bold">{titles[a.kind]}</p><p className="mt-1 break-words text-sm leading-5 text-muted">{a.groups} · {fullDate(a.visitDate, lang)}{a.status && ` · ${statusLabel(a.status, t)}`}</p>
        <div className="mt-1 flex flex-wrap gap-x-3">{a.ids.map((id, index) => <button key={id} onClick={() => choose(id)} className="min-h-11 text-sm font-semibold text-wine hover:underline">{a.ids.length === 1 ? t('View booking', 'Lihat tempahan') : `${t('View visit', 'Lihat lawatan')} ${index + 1}`}</button>)}</div>
      </div>
    </div>
  </li>)}</ul>
}
function MonthNavigation({ month, set, today, lang, t }: { month: string; set: (value: string) => void; today: string; lang: Lang; t: T }) {
  function step(delta: number) {
    const start = new Date(`${month}-01T00:00:00Z`)
    start.setUTCMonth(start.getUTCMonth() + delta)
    set(start.toISOString().slice(0, 7))
  }
  return <div className="flex flex-wrap items-center gap-1.5" aria-label={t('Month navigation', 'Navigasi bulan')}>
    <button className={iconButton} aria-label={t('Previous month', 'Bulan sebelumnya')} onClick={() => step(-1)}><Icon name="prev" size={16} /></button>
    <p className="min-w-32 px-2 text-center text-sm font-bold" aria-live="polite">{formatDate(month + '-01', lang, { month: 'long', year: 'numeric' })}</p>
    <button className={iconButton} aria-label={t('Next month', 'Bulan seterusnya')} onClick={() => step(1)}><Icon name="next" size={16} /></button>
    <button className={secondary} onClick={() => set(today.slice(0, 7))}>{t('This month', 'Bulan ini')}</button>
  </div>
}
function Calendar({ visits, month, setMonth, date, setDate, today, choose, alerts, t, lang }: { visits: Visit[]; month: string; setMonth: (s: string) => void; date: string; setDate: (s: string) => void; today: string; choose: (id: ID) => void; alerts: Alert[]; t: T; lang: Lang }) {
  const start = new Date(month + '-01T00:00:00Z')
  const offset = (start.getUTCDay() + 6) % 7
  const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate()
  const byDay = new Map<string, Visit[]>()
  for (const b of visits) if (b.status !== 'cancelled' && dayOf(b).startsWith(month)) byDay.set(dayOf(b), [...(byDay.get(dayOf(b)) ?? []), b])
  const conflictDates = new Set(alerts.filter(a => a.kind === 'guide' || a.kind === 'time').map(a => a.visitDate))
  return <div className="grid gap-4 2xl:grid-cols-[1.6fr_1fr]">
    <section className={panel}><Heading title={t('Visit calendar', 'Kalendar lawatan')} note="MYT (UTC+8)" action={<MonthNavigation month={month} set={v => { setMonth(v); setDate(v === today.slice(0, 7) ? today : v + '-01') }} today={today} lang={lang} t={t} />} />
      <div className="grid grid-cols-7 text-center">{Array.from({ length: 7 }, (_, i) => <div className="py-3 text-sm font-bold text-muted" key={i}>{formatDate(shiftDay('2024-01-01', i), lang, { weekday: 'short' })}</div>)}
        {Array.from({ length: Math.ceil((end + offset) / 7) * 7 }, (_, i) => {
          const d = i - offset + 1, key = `${month}-${String(d).padStart(2, '0')}`, count = byDay.get(key)?.length ?? 0
          if (d < 1 || d > end) return <div className="border-t border-line bg-paper" key={i} />
          return <button key={i} onClick={() => setDate(key)} aria-current={key === today ? 'date' : undefined} aria-pressed={key === date}
            aria-label={`${fullDate(key, lang)} · ${count} ${t('visits', 'lawatan')}${conflictDates.has(key) ? ` · ${t('Conflict', 'Pertindihan')}` : ''}`}
            className={`flex min-h-16 flex-col items-center gap-1 border-t border-r border-line py-2 text-sm sm:min-h-20 ${key === date ? 'bg-[#eaddd3] font-bold text-wine' : 'hover:bg-paper'} ${i % 7 === 6 ? 'border-r-0' : ''}`}>
            <span className={`grid size-7 place-items-center ${key === today ? 'rounded-full bg-wine text-white' : ''}`}>{d}</span>
            {count > 0 && <span className={`rounded-full px-1.5 text-xs font-bold ${conflictDates.has(key) ? 'bg-[#efdadb] text-wine' : 'bg-[#e6ebe2] text-[#375540]'}`}>{count}<span className="hidden md:inline"> {t('visits', 'lawatan')}</span></span>}
          </button>
        })}
      </div>
    </section>
    <section className={`${panel} self-start`}><Heading title={fullDate(date, lang)} note={t('Selected day', 'Tarikh dipilih')} /><VisitList bookings={byDay.get(date) ?? []} choose={choose} t={t} lang={lang} />
      {conflictDates.has(date) && <div className="border-t border-line"><Heading title={t('Schedule conflicts', 'Pertindihan jadual')} /><AlertList items={alerts.filter(a => (a.kind === 'guide' || a.kind === 'time') && a.visitDate === date)} seenAt="" choose={choose} t={t} lang={lang} /></div>}
    </section>
  </div>
}

function exportCsv(rows: Visit[], month: string, t: T, guides: GuideOption[]) {
  const escape = (value: string | number) => {
    const string = typeof value === 'string' && /^[\s]*[=+\-@]|^[\t\r\n]/.test(value) ? `'${value}` : String(value)
    return `"${string.replaceAll('"', '""')}"`
  }
  const records = [
    [t('Reference', 'Rujukan'), t('Group', 'Kumpulan'), t('Visit date', 'Tarikh lawatan'), t('Time (MYT)', 'Waktu (MYT)'), t('Status', 'Status'), t('Students', 'Pelajar'), t('Guardians', 'Penjaga'), t('Guide', 'Pemandu'), t('Rate (RM)', 'Kadar (RM)'), t('Total (RM)', 'Jumlah (RM)')],
    ...rows.map(b => [b.bookingReference, b.groupName, dayOf(b), b.timeOfVisit, statusLabel(b.status, t), b.studentCount, b.teacherGuardianCount, nameOf(b.guide, guides) ?? '', RATE, b.studentCount * RATE]),
  ]
  const url = URL.createObjectURL(new Blob(['\uFEFF', records.map(row => row.map(escape).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a'); link.href = url; link.download = `GVMS-${month}.csv`; link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
function ReportView({ visits, month, setMonth, today, lang, t, choose, guides }: { visits: Visit[]; month: string; setMonth: (m: string) => void; today: string; lang: Lang; t: T; choose: (id: ID) => void; guides: GuideOption[] }) {
  const summary = report(visits, month)
  const counts = Object.entries(summary.rows.reduce<Record<string, number>>((all, visit) => {
    const label = visit.guidedTour ? visit.guidedTourLanguage === 'Bahasa Melayu' ? 'Bahasa Melayu' : t('English', 'Bahasa Inggeris') : t('Self-guided', 'Kendiri')
    all[label] = (all[label] ?? 0) + 1
    return all
  }, {})).sort((a, b) => b[1] - a[1])
  return <div className="grid gap-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><MonthNavigation month={month} set={setMonth} today={today} lang={lang} t={t} /><button className={primary} onClick={() => exportCsv(summary.rows, month, t, guides)}><Icon name="download" size={17} />{t('Export CSV', 'Eksport CSV')}</button></div>
    <Cards metrics={[
      [t('Visit fees', 'Yuran lawatan'), money(summary.total, lang), t('RM10 per student', 'RM10 bagi setiap pelajar'), 'income'],
      [t('Group visits', 'Lawatan berkumpulan'), number(summary.rows.length, lang), t('Confirmed or completed', 'Disahkan atau selesai'), 'visits'],
      [t('Students', 'Pelajar'), number(summary.students, lang), t('Charged at the student rate', 'Dikira pada kadar pelajar'), 'guests'],
      [t('Total visitors', 'Jumlah pelawat'), number(summary.visitors, lang), t('Includes teachers and guardians', 'Termasuk guru dan penjaga'), 'guests'],
    ]} />
    <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
      <section className={panel}><Heading title={t('Visits in this report', 'Lawatan dalam laporan ini')} /><VisitList bookings={summary.rows} choose={choose} dated lang={lang} t={t} /></section>
      <section className={`${panel} self-start`}><Heading title={t('Tour preferences', 'Pilihan lawatan')} />{counts.length ? <div className="grid gap-4 p-5">{counts.map(([label, count]) => <div key={label}><div className="mb-2 flex justify-between gap-2 text-sm"><span>{label}</span><strong>{number(count, lang)}</strong></div><div className="h-2 rounded-full bg-paper"><div className="h-full rounded-full bg-wine" style={{ width: `${(count / summary.rows.length) * 100}%` }} /></div></div>)}</div> : <Empty>{t('No qualifying visits this month.', 'Tiada lawatan yang layak pada bulan ini.')}</Empty>}</section>
    </div>
  </div>
}

function Drawer({ title, caption, close, t, children }: { title: string; caption?: string; close: () => void; t: T; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    const from = document.activeElement
    el?.showModal()
    return () => { el?.close(); if (from instanceof HTMLElement) from.focus() }
  }, [])
  return <dialog ref={ref} aria-labelledby="drawer-title" onCancel={e => { e.preventDefault(); close() }}
    onClick={e => { if (e.target === e.currentTarget) close() }}
    className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-xl border-l border-line bg-panel p-0 text-ink shadow-2xl backdrop:bg-[#252321]/50">
    <div className="min-h-full px-5 py-6 sm:px-8">
      <header className="flex items-start justify-between gap-4 border-b border-line pb-5"><div className="min-w-0">{caption && <p className={eyebrow}>{caption}</p>}<h2 id="drawer-title" className="mt-1 break-words font-serif text-3xl tracking-tight">{title}</h2></div><button aria-label={t('Close', 'Tutup')} className={iconButton} onClick={close}><Icon name="close" /></button></header>
      <div className="pt-5">{children}</div>
    </div>
  </dialog>
}
function EditBooking({ visit, guides, alerts, t, lang, onSave }: { visit: Visit; guides: GuideOption[]; alerts: Alert[]; t: T; lang: Lang; onSave: () => void }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const guideId = idOf(visit.guide)
  const conflicts = alerts.filter(a => (a.kind === 'guide' || a.kind === 'time') && a.ids.includes(visit.id))
  const rows = [
    [t('Contact', 'Untuk dihubungi'), visit.bookerFullName], [t('Email', 'E-mel'), <a className="underline" href={`mailto:${visit.email}`}>{visit.email}</a>],
    [t('Phone', 'Telefon'), <a className="underline" href={`tel:${visit.phone.replace(/[^\d+]/g, '')}`}>{visit.phone}</a>],
    [t('Group size', 'Saiz kumpulan'), `${number(visit.studentCount, lang)} ${t('students', 'pelajar')} · ${number(visit.teacherGuardianCount, lang)} ${t('guardians', 'penjaga')}`],
    [t('Tour', 'Lawatan'), visit.guidedTour ? visit.guidedTourLanguage : t('Self-guided', 'Kendiri')],
    [t('Programme', 'Program'), visit.programs?.join(', ') || t('General admission', 'Kemasukan umum')],
    ['BIMP', !visit.bimp || visit.bimp === 'None' ? t('None', 'Tiada') : visit.bimp],
    [t('Visit fees', 'Yuran lawatan'), billable(visit) ? money(visit.studentCount * RATE, lang) : '—'],
    ...(visit.notes ? [[t('Requests', 'Permintaan'), visit.notes]] : []),
  ]
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const f = new FormData(event.currentTarget)
    setBusy(true); setError('')
    const result = await send({ action: 'edit', id: String(visit.id), ...Object.fromEntries(f) })
    setBusy(false)
    if (result.error) setError(result.error)
    else onSave()
  }
  return <><StatusBadge value={visit.status} t={t} />
    {conflicts.length > 0 && <div className="mt-4 rounded border border-[#dec0bc] bg-[#f5e7e4] p-3 text-sm text-wine"><strong>{t('Schedule conflict detected', 'Pertindihan jadual dikesan')}</strong><p className="mt-1">{t('Review the guide or change the visit time to resolve the conflict.', 'Semak pemandu atau ubah waktu lawatan untuk menyelesaikan pertindihan.')}</p></div>}
    <form className="mt-5 grid gap-4 rounded border border-line bg-paper p-4" onSubmit={save}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('Status', 'Status')}><select name="status" className={control} defaultValue={visit.status}>{statuses.map(s => <option key={s} value={s}>{statusLabel(s, t)}</option>)}</select></Field>
        <Field label={t('Assigned guide', 'Pemandu ditugaskan')}><select name="guide" className={control} defaultValue={guideId ?? ''}>
          <option value="">{t('Unassigned', 'Belum ditugaskan')}</option>{visit.guidedTour && guides.filter(g => g.active || g.id === guideId).map(g => <option value={g.id} key={g.id}>{g.name}{!g.active && ` (${t('Inactive', 'Tidak aktif')})`}</option>)}
        </select></Field>
        <Field label={t('Visit date', 'Tarikh lawatan')}><input name="day" className={control} type="date" defaultValue={dayOf(visit)} required /></Field>
        <Field label={t('Start time (MYT)', 'Waktu mula (MYT)')}><input name="time" className={control} type="time" defaultValue={visit.timeOfVisit} required /></Field>
      </div>
      {error && <p className="text-sm text-wine" role="alert">{errorText(error, t)}</p>}
      <button className={`${primary} justify-self-start`} disabled={busy}>{busy ? t('Saving…', 'Sedang menyimpan…') : t('Save changes', 'Simpan perubahan')}<Icon name="check" size={16} /></button>
    </form>
    <dl className="mt-5">{rows.map(([label, value], i) => <div key={i} className="grid grid-cols-[.65fr_1fr] gap-4 border-b border-line py-3 text-sm"><dt className="font-semibold text-muted">{label}</dt><dd className="min-w-0 break-words">{value || '—'}</dd></div>)}</dl>
  </>
}
function AddVisitor({ bookings, t, done }: { bookings: Visit[]; t: T; done: () => void }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const f = new FormData(event.currentTarget); setBusy(true); setError('')
    const result = await send({ action: 'visitor', ...Object.fromEntries(f) }); setBusy(false)
    if (result.error) setError(result.error); else done()
  }
  return <form className="grid gap-4" onSubmit={save}>
    <Field label={t('Full name', 'Nama penuh')}><input className={control} name="name" minLength={2} maxLength={120} required /></Field>
    <Field label={t('Group booking', 'Tempahan kumpulan')}><select name="booking" className={control} required><option value="">{t('Select a booking', 'Pilih tempahan')}</option>{bookings.map(b => <option value={b.id} key={b.id}>{b.groupName} · {b.bookingReference}</option>)}</select></Field>
    <Field label={t('Visitor type', 'Jenis pelawat')}><select className={control} name="type">{visitorTypes.map(value => <option key={value} value={value}>{visitorLabel(value, t)}</option>)}</select></Field>
    <Field label={t('Attendance', 'Kehadiran')}><select className={control} name="attendance">{attendance.map(value => <option key={value} value={value}>{statusLabel(value, t)}</option>)}</select></Field>
    {error && <p role="alert" className="text-sm text-wine">{errorText(error, t)}</p>}
    <button className={`${primary} justify-self-start`} disabled={busy}>{busy ? t('Saving…', 'Sedang menyimpan…') : t('Save visitor', 'Simpan pelawat')}</button>
  </form>
}

export default function Dashboard({ name, today, now, bookings, guides, visitors, seenAt }: { name: string; today: string; now: string; bookings: Visit[]; guides: GuideOption[]; visitors: Visitor[]; seenAt: string }) {
  const router = useRouter()
  const { t, lang, change } = useLanguage()
  const [active, setActive] = useState<View>('overview')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [mobile, setMobile] = useState(false)
  const [selected, setSelected] = useState<ID | null>(null)
  const [create, setCreate] = useState(false)
  const [visitor, setVisitor] = useState(false)
  const [message, setMessage] = useState<{ type: 'saved' | 'created' | 'visitor' | 'error'; detail?: string } | null>(null)
  const [month, setMonth] = useState(today.slice(0, 7))
  const [reportMonth, setReportMonth] = useState(today.slice(0, 7))
  const [date, setDate] = useState(today)
  const [range, setRange] = useState<'today' | 'week' | 'all'>('today')
  const [leaving, setLeaving] = useState(false)
  const [marking, setMarking] = useState(false)
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === 'visible') router.refresh() }
    const timer = window.setInterval(refresh, 30000)
    document.addEventListener('visibilitychange', refresh)
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', refresh) }
  }, [router])

  const visit = bookings.find(b => b.id === selected)
  const alerts = liveAlerts(bookings, today)
  const unread = alerts.filter(a => Date.parse(a.date) > (Date.parse(seenAt) || 0))
  const visitsToday = bookings.filter(b => dayOf(b) === today && b.status !== 'cancelled')
  const todayExpected = visitsToday.filter(b => b.status !== 'pending')
  const pending = bookings.filter(b => b.status === 'pending')
  const weekEnd = shiftDay(today, 6)
  const agenda = (range === 'today' ? visitsToday : bookings.filter(b => b.status !== 'cancelled' && dayOf(b) >= today && (range === 'all' || dayOf(b) <= weekEnd))).sort(compareVisits)
  const search = query.trim().toLocaleLowerCase(lang === 'ms' ? 'ms-MY' : 'en-MY')
  const matches = (v: Visit) => `${v.groupName} ${v.bookingReference} ${v.bookerFullName}`.toLowerCase().includes(search)
  const firstName = name.includes('@') ? '' : name.trim().split(/\s+/)[0]
  const hour = new Date(Date.parse(now) + 8 * 3600000).getUTCHours()
  const greeting = hour < 12 ? t('Good morning', 'Selamat pagi') : hour < 19 ? t('Good afternoon', 'Selamat petang') : t('Good evening', 'Selamat malam')
  const navText = nav.find(item => item[0] === active)!
  const navigate = (page: View) => { setActive(page); setQuery(''); setMobile(false); setMessage(null) }
  const open = (id: ID) => setSelected(id)
  async function signOut() {
    setLeaving(true)
    const result = await send({ action: 'logout' })
    if (result.error) { setLeaving(false); setMessage({ type: 'error', detail: result.error }) }
    else window.location.replace('/')
  }
  async function markRead() {
    setMarking(true)
    const result = await send({ action: 'seen', through: now })
    setMarking(false)
    if (result.error) setMessage({ type: 'error', detail: result.error }); else router.refresh()
  }
  const feedback = !message ? null : message.type === 'error' ? errorText(message.detail || '', t) : message.type === 'saved' ? t('Booking updated.', 'Tempahan dikemas kini.') : message.type === 'visitor' ? t('Visitor saved.', 'Pelawat disimpan.') : `${t('Booking request saved', 'Permohonan tempahan disimpan')} · ${message.detail}`
  return <div className="min-h-screen bg-paper text-ink">
    <div className="lg:grid lg:grid-cols-[238px_minmax(0,1fr)]">
      <aside className={`${mobile ? 'flex' : 'hidden'} flex-col gap-4 bg-charcoal px-4 py-5 text-[#f4eee6] lg:sticky lg:top-0 lg:flex lg:h-dvh lg:overflow-y-auto`}>
        <div className="flex items-center justify-between gap-2 border-b border-[#4d443e] pb-5"><Brand t={t} dark /><button className="grid size-11 place-items-center lg:hidden" aria-label={t('Close menu', 'Tutup menu')} onClick={() => setMobile(false)}><Icon name="close" /></button></div>
        <nav className="grid gap-1" aria-label={t('Staff navigation', 'Navigasi kakitangan')}>{nav.map(([key, icon, en, bm]) => <button key={key} aria-current={active === key ? 'page' : undefined} onClick={() => navigate(key)}
          className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-left text-sm ${active === key ? 'bg-[#443b35] font-bold text-white' : 'text-[#f0e4d9] hover:bg-[#3a322d]'}`}><Icon name={icon} size={17} /><span>{t(en, bm)}</span>{key === 'alerts' && unread.length > 0 && <span className="ml-auto rounded-full bg-[#8e3540] px-2 py-0.5 text-xs text-white">{unread.length}</span>}</button>)}</nav>
        <div className="mt-auto grid gap-2">
          <Link className="flex min-h-11 items-center gap-3 rounded px-3 text-sm hover:bg-[#3a322d]" href="/book"><Icon name="external" size={16} />{t('Public booking form', 'Borang tempahan awam')}</Link>
          <div className="flex items-center gap-3 border-t border-[#4d443e] px-2 pt-4"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#ead9ca] font-serif font-semibold text-ink">{name.trim().slice(0, 1).toUpperCase()}</span><div className="min-w-0"><p className="truncate text-sm font-bold" title={name}>{name}</p><p className="text-sm text-[#e3d3c3]">{t('Museum staff', 'Kakitangan muzium')}</p></div></div>
          <button className="flex min-h-11 items-center gap-3 rounded px-3 text-left text-sm hover:bg-[#3a322d]" onClick={signOut} disabled={leaving}><Icon name="exit" size={17} />{t('Sign out', 'Log keluar')}</button>
        </div>
      </aside>
      <main className="min-w-0">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-7 xl:px-10">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <button aria-label={t('Toggle navigation', 'Togol navigasi')} aria-expanded={mobile} className={`${iconButton} lg:hidden`} onClick={() => setMobile(!mobile)}><Icon name="menu" /></button>
            <div className="relative min-w-0 flex-1 sm:max-w-72"><span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-muted"><Icon name="search" size={17} /></span><input className={`${control} border-transparent bg-transparent! pl-9 hover:border-line`} value={query} aria-label={t('Search bookings or visitors', 'Cari tempahan atau pelawat')} placeholder={active === 'visitors' ? t('Search visitors…', 'Cari pelawat…') : t('Search bookings…', 'Cari tempahan…')} onChange={e => { if (active !== 'visitors' && active !== 'bookings') { setActive('bookings'); setFilter('all') } setQuery(e.target.value) }} /></div>
          </div>
          <div className="flex flex-wrap items-center gap-2"><LanguageSwitch lang={lang} change={change} /><button className={`${iconButton} relative`} onClick={() => navigate('alerts')} aria-label={`${t('Notifications', 'Pemberitahuan')} (${unread.length})`}><Icon name="bell" size={17} />{unread.length > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-wine" />}</button><button className={primary} onClick={() => setCreate(true)}><Icon name="plus" size={17} />{t('New visit', 'Lawatan baharu')}</button></div>
        </header>
        <div className="mx-auto max-w-[1500px] px-4 py-7 sm:px-7 xl:px-10 xl:py-9">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div><p className={eyebrow}>{formatDate(today, lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p><h1 className="mt-2 font-serif text-[clamp(2.2rem,5vw,3.6rem)] leading-tight tracking-[-.045em]">{active === 'overview' ? `${greeting}${firstName ? `, ${firstName}` : ''}.` : t(navText[2], navText[3])}</h1><p className="mt-2 text-sm text-muted">{t(...descriptions[active])}</p></div>
            {active === 'overview' && <button className="flex min-h-11 items-center gap-2 text-sm font-bold text-wine hover:underline" onClick={() => navigate('calendar')}>{t('View full calendar', 'Lihat kalendar penuh')}<Icon name="arrow" size={16} /></button>}
          </div>
          {feedback && <p role={message?.type === 'error' ? 'alert' : 'status'} className="mb-4 rounded border border-line bg-panel p-3 text-sm text-wine">{feedback}</p>}
          {active === 'overview' && <div className="grid gap-4">
            <Cards metrics={[
              [t('Visits today', 'Lawatan hari ini'), number(visitsToday.length, lang), `${number(todayExpected.length, lang)} ${t('confirmed or completed', 'disahkan atau selesai')}`, 'visits'],
              [t('Expected visitors', 'Pelawat dijangka'), number(todayExpected.reduce((sum, v) => sum + people(v), 0), lang), t('Confirmed and completed today', 'Disahkan dan selesai hari ini'), 'guests'],
              [t('Pending approval', 'Menunggu kelulusan'), number(pending.length, lang), t('Across all bookings', 'Daripada semua tempahan'), 'pending'],
              [t('Visit fees this month', 'Yuran lawatan bulan ini'), money(report(bookings, today.slice(0, 7)).total, lang), t('RM10 per student', 'RM10 bagi setiap pelajar'), 'income'],
            ]} />
            <div className="grid gap-4 xl:grid-cols-[1.7fr_1fr]">
              <section className={panel}><Heading title={range === 'today' ? t('Today’s visits', 'Lawatan hari ini') : t('Upcoming visits', 'Lawatan akan datang')} note={`${number(agenda.length, lang)} ${t('groups scheduled', 'kumpulan dijadualkan')}`} action={<div className="flex rounded border border-line bg-paper p-0.5">{([['today', 'Today', 'Hari ini'], ['week', '7 days', '7 hari'], ['all', 'All', 'Semua']] as const).map(([key, en, bm]) => <button className={`min-h-11 rounded px-2.5 text-sm font-semibold ${range === key ? 'bg-panel text-wine' : 'text-muted'}`} key={key} aria-pressed={range === key} onClick={() => setRange(key)}>{t(en, bm)}</button>)}</div>} /><VisitList bookings={agenda} choose={open} t={t} lang={lang} dated={range !== 'today'} /></section>
              <div className="grid content-start gap-4"><div className="overflow-hidden rounded-md"><MuseumImage t={t} spotlight /></div>
                <section className={panel}><Heading title={t('Needs attention', 'Perlu perhatian')} note={`${number(unread.length, lang)} ${t('unread updates', 'kemas kini belum dibaca')}`} action={<button className={iconButton} aria-label={t('View all notifications', 'Lihat semua pemberitahuan')} onClick={() => navigate('alerts')}><Icon name="arrow" size={17} /></button>} /><AlertList items={unread.slice(0, 3)} seenAt={seenAt} choose={open} t={t} lang={lang} /></section>
              </div>
            </div>
          </div>}
          {active === 'bookings' && <section className={panel}><Heading title={t('Booking requests', 'Permohonan tempahan')} action={<label className="flex items-center gap-2 text-sm font-semibold">{t('Status', 'Status')}<select className={control} value={filter} onChange={e => setFilter(e.target.value)}><option value="all">{t('All', 'Semua')}</option>{statuses.map(s => <option key={s} value={s}>{statusLabel(s, t)}</option>)}</select></label>} /><VisitList bookings={bookings.filter(b => (filter === 'all' || b.status === filter) && matches(b))} choose={open} t={t} lang={lang} dated /></section>}
          {active === 'visitors' && <section className={panel}><Heading title={t('Visitor records', 'Rekod pelawat')} action={<button className={primary} onClick={() => setVisitor(true)} disabled={!bookings.length}><Icon name="plus" size={16} />{t('Add visitor', 'Tambah pelawat')}</button>} />
            {visitors.length ? <ul>{visitors.map(v => {
              const b = bookings.find(b => b.id === idOf(v.booking as Visit['guide']))
              if (!`${v.fullName} ${b?.groupName ?? ''}`.toLowerCase().includes(search)) return null
              return <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 last:border-0"><div><p className="text-sm font-bold">{v.fullName}</p><p className="mt-1 text-sm text-muted">{b?.groupName ?? '—'} · {visitorLabel(v.visitorType, t)}</p></div><StatusBadge value={v.attendanceStatus} t={t} /></li>
            })}</ul> : <Empty icon="users">{bookings.length ? t('No visitors recorded yet.', 'Tiada pelawat direkodkan lagi.') : t('Create a booking before adding visitors.', 'Cipta tempahan sebelum menambah pelawat.')}</Empty>}
          </section>}
          {active === 'calendar' && <Calendar visits={bookings} month={month} setMonth={setMonth} date={date} setDate={setDate} today={today} choose={open} alerts={alerts} t={t} lang={lang} />}
          {active === 'alerts' && <section className={panel}><Heading title={t('Activity notifications', 'Pemberitahuan aktiviti')} note={`${number(unread.length, lang)} ${t('unread updates', 'kemas kini belum dibaca')}`} action={<button className={secondary} disabled={marking || !unread.length} onClick={markRead}><Icon name="check" size={16} />{t('Mark all as read', 'Tanda semua telah dibaca')}</button>} /><AlertList items={alerts} seenAt={seenAt} choose={open} t={t} lang={lang} /></section>}
          {active === 'reports' && <ReportView visits={bookings} month={reportMonth} setMonth={setReportMonth} today={today} choose={open} guides={guides} lang={lang} t={t} />}
        </div>
      </main>
    </div>
    {visit && <Drawer title={visit.groupName} caption={visit.bookingReference} close={() => setSelected(null)} t={t}><EditBooking key={visit.id} visit={visit} guides={guides} alerts={alerts} t={t} lang={lang} onSave={() => { setSelected(null); setMessage({ type: 'saved' }); router.refresh() }} /></Drawer>}
    {create && <Drawer title={t('New group visit', 'Lawatan berkumpulan baharu')} close={() => setCreate(false)} t={t}><BookingForm lang={lang} t={t} onCancel={() => setCreate(false)} done={ref => { setCreate(false); navigate('bookings'); setFilter('all'); setMessage({ type: 'created', detail: ref }); router.refresh() }} /></Drawer>}
    {visitor && <Drawer title={t('Add visitor', 'Tambah pelawat')} close={() => setVisitor(false)} t={t}><AddVisitor bookings={bookings} t={t} done={() => { setVisitor(false); setMessage({ type: 'visitor' }); router.refresh() }} /></Drawer>}
  </div>
}
