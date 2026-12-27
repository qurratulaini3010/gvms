'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type FormEvent, type ReactNode, useEffect, useState } from 'react'
import { bimpOptions, localDay, programmes, type Lang } from '@/lib/gvms'

export type T = (en: string, bm: string) => string
export function useLanguage() {
  const [lang, setLang] = useState<Lang>('en')
  useEffect(() => {
    const sync = () => {
      const next = localStorage.getItem('gvms-language') === 'ms' ? 'ms' : 'en'
      setLang(next)
      document.documentElement.lang = next === 'ms' ? 'ms-MY' : 'en-MY'
    }
    sync()
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  function change(next: Lang) {
    localStorage.setItem('gvms-language', next)
    document.documentElement.lang = next === 'ms' ? 'ms-MY' : 'en-MY'
    setLang(next)
  }
  return { lang, change, t: ((en, bm) => lang === 'ms' ? bm : en) as T }
}
export const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-wine px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#6b222c] disabled:opacity-65'
export const secondary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-line bg-panel px-3.5 py-2 text-sm font-semibold text-ink hover:bg-paper disabled:opacity-65'
export const control = 'min-h-11 w-full rounded-md border border-line bg-white/50 px-3 py-2.5 text-sm text-ink placeholder:text-muted'
export const eyebrow = 'text-sm font-bold uppercase tracking-[.16em] text-wine'
const paths = {
  museum: 'M3 9h18L12 3 3 9Zm2 3v6m4-6v6m6-6v6m4-6v6M3 21h18',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5zM12 14v3',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  booking: 'M6 3h10l3 3v15H6zM9 10h7m-7 4h7m-7 4h4',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 21v-2a4 4 0 0 0-3-3.9M17 3a4 4 0 0 1 0 8',
  calendar: 'M3 6h18v15H3zM7 3v6m10-6v6M3 11h18',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM14 21h-4',
  report: 'M4 19v-6m5 6V9m5 10V4m5 15V7M2 22h20',
  search: 'M20 20l-4-4m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
  plus: 'M12 5v14M5 12h14',
  menu: 'M4 6h16M4 12h16M4 18h16',
  close: 'm6 6 12 12M18 6 6 18',
  next: 'm9 5 7 7-7 7',
  prev: 'm15 5-7 7 7 7',
  exit: 'M10 4H4v16h6m-1-8h12m-4-4 4 4-4 4',
  download: 'M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5',
  clock: 'M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  check: 'm5 12 4 4L19 6',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm13 0a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z',
  hide: 'm3 3 18 18M2 12s4-7 10-7c6 0 10 7 10 7a17 17 0 0 1-3 3.4M6 7a18 18 0 0 0-4 5s4 7 10 7a9 9 0 0 0 4-1',
  external: 'M13 4h7v7m0-7-9 9M10 5H4v15h15v-6',
}
export function Icon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0"><path d={paths[name]} /></svg>
}
export function Brand({ t, dark = false }: { t: T; dark?: boolean }) {
  return <div className="flex items-center gap-3">
    <span className={`grid size-11 shrink-0 place-items-center rounded-md border ${dark ? 'border-[#66554a] bg-[#392f2a] text-[#f2dec8]' : 'border-[#d8b9a5] bg-[#eee0d4] text-wine'}`}><Icon name="museum" size={22} /></span>
    <div><div className={`font-serif text-[24px] leading-none tracking-[.08em] ${dark ? 'text-white' : 'text-ink'}`}>GVMS</div><div className={`mt-1 text-sm leading-tight ${dark ? 'text-[#e6dacf]' : 'text-muted'}`}>{t('Group Visit Management', 'Pengurusan Lawatan Berkumpulan')}</div></div>
  </div>
}
export function LanguageSwitch({ lang, change }: { lang: Lang; change: (lang: Lang) => void }) {
  return <div className="inline-flex shrink-0 rounded-md border border-line bg-panel p-0.5 text-sm font-bold" role="group" aria-label={lang === 'ms' ? 'Bahasa' : 'Language'}>
    {(['en', 'ms'] as const).map(key => <button type="button" key={key} aria-pressed={lang === key} aria-label={key === 'en' ? 'English' : 'Bahasa Melayu'} onClick={() => change(key)}
      className={`min-h-11 min-w-11 rounded-sm ${lang === key ? 'bg-[#ebded6] text-[#68232c]' : 'text-muted hover:bg-paper'}`}>{key === 'en' ? 'EN' : 'BM'}</button>)}
  </div>
}
export function MuseumImage({ t, spotlight = false }: { t: T; spotlight?: boolean }) {
  const [failed, setFailed] = useState(false)
  return <div className={`relative isolate flex overflow-hidden bg-[#49392e] text-white ${spotlight ? 'min-h-[254px] w-full items-end' : 'min-h-76 items-end sm:min-h-100 lg:min-h-full'}`}>
    {!failed && <Image src="/assets/museum-interior.png" alt={t('Curving museum staircase and warm stone interiors', 'Tangga melengkung dan ruang dalaman muzium daripada batu')} fill sizes={spotlight ? '(max-width: 1100px) 100vw, 360px' : '(max-width: 1024px) 100vw, 48vw'} className="object-cover object-[52%_48%]" onError={() => setFailed(true)} />}
    <div className="absolute inset-0 bg-linear-to-t from-[#1c1613] via-[#261b13]/25 to-[#261b13]/10" />
    <div className={`relative w-full ${spotlight ? 'p-6' : 'p-7 sm:p-11 xl:p-14'}`}>
      <div className="mb-4 flex items-center gap-3 text-sm font-semibold uppercase tracking-[.18em]"><span className="h-px w-7 bg-[#e5c5a8]" />{t('Museum spotlight', 'Sorotan muzium')}</div>
      <h2 className={`font-serif leading-tight ${spotlight ? 'text-3xl' : 'text-4xl xl:text-5xl'}`}>{t('The Atrium', 'Atrium')}</h2>
      {!spotlight && <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#fff6ed]">{t('A meeting place for curiosity, culture and discovery.', 'Ruang pertemuan untuk meneroka budaya dan mencetus rasa ingin tahu.')}</p>}
    </div>
  </div>
}
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="grid min-w-0 gap-2 text-sm font-semibold">{label}{children}</label>
}
export async function send(data: object): Promise<{ error?: string; reference?: string }> {
  try {
    const res = await fetch('/api/gvms', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
    return await res.json()
  } catch { return { error: 'unavailable' } }
}
export function errorText(error: string, t: T) {
  switch (error) {
    case 'credentials': return t('The email or password was not accepted.', 'E-mel atau kata laluan tidak diterima.')
    case 'unauthorized': return t('Your staff session has expired. Sign in again to continue.', 'Sesi kakitangan telah tamat. Log masuk semula.')
    case 'pastDate': return t('Choose today or a future date.', 'Pilih hari ini atau tarikh akan datang.')
    case 'invalidSchedule': return t('The visit must start and finish on the same day.', 'Lawatan mesti bermula dan tamat pada hari yang sama.')
    case 'invalidGuide': return t('Choose an active guide for a guided visit.', 'Pilih pemandu aktif untuk lawatan berpandu.')
    case 'invalid': return t('Check the fields and try again.', 'Semak maklumat dan cuba lagi.')
    default: return t('GVMS is temporarily unavailable. Please try again.', 'GVMS tidak tersedia buat sementara waktu. Sila cuba lagi.')
  }
}
const publicLink = (lang: Lang) => lang === 'ms' ? '/book?lang=ms' : '/book'
export function Login() {
  const { t, lang, change } = useLanguage()
  const router = useRouter()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    const result = await send({ action: 'login', email: form.get('email'), password: form.get('password') })
    if (result.error) { setError(result.error); setBusy(false) }
    else router.refresh()
  }
  return <main className="min-h-screen bg-paper text-ink">
    <header className="mx-auto flex max-w-[1450px] flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-9 lg:px-12">
      <Brand t={t} />
      <div className="flex flex-wrap items-center gap-3"><Link className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-wine hover:underline" href={publicLink(lang)}>{t('Public booking', 'Tempahan awam')}<Icon name="external" size={15} /></Link><LanguageSwitch lang={lang} change={change} /></div>
    </header>
    <div className="mx-auto grid min-h-[min(680px,calc(100vh-148px))] max-w-[1450px] px-5 sm:px-9 lg:grid-cols-[.95fr_1.05fr] lg:px-12">
      <section className="flex items-center justify-center border border-line bg-panel px-6 py-12 sm:p-12 xl:p-16">
        <div className="w-full max-w-[375px]">
          <p className={`${eyebrow} flex items-center gap-2`}><Icon name="lock" size={16} /> {t('Staff portal', 'Portal kakitangan')}</p>
          <h1 className="mt-5 font-serif text-[clamp(2.5rem,6vw,4rem)] leading-[1.05] tracking-[-.045em]">{t('Staff sign-in', 'Log masuk kakitangan')}</h1>
          <p className="mt-4 text-sm leading-6 text-muted">{t('Sign in with your staff account to manage group visits, schedules, and monthly reports.', 'Log masuk dengan akaun kakitangan untuk mengurus lawatan berkumpulan, jadual dan laporan bulanan.')}</p>
          <form className="mt-8 grid gap-4" onSubmit={login}>
            <Field label={t('Staff email', 'E-mel kakitangan')}><input className={control} name="email" type="email" autoComplete="username" placeholder="name@example.com" maxLength={254} required /></Field>
            <Field label={t('Password', 'Kata laluan')}><span className="relative block"><input className={`${control} pr-12`} name="password" type={show ? 'text' : 'password'} autoComplete="current-password" placeholder={t('Enter your password', 'Masukkan kata laluan anda')} required /><button className="absolute inset-y-0 right-0 grid min-w-11 place-items-center text-muted" type="button" onClick={() => setShow(!show)} aria-pressed={show} aria-label={show ? t('Hide password', 'Sembunyikan kata laluan') : t('Show password', 'Papar kata laluan')}><Icon name={show ? 'hide' : 'eye'} /></button></span></Field>
            {error && <p role="alert" className="text-sm font-medium text-wine">{errorText(error, t)}</p>}
            <button className={`${primary} mt-2 justify-between!`} disabled={busy}>{busy ? t('Signing in…', 'Sedang log masuk…') : t('Sign in', 'Log masuk')}<Icon name="arrow" /></button>
          </form>
          <p className="mt-6 border-t border-line pt-4 text-sm text-muted">{t('Planning a visit?', 'Merancang lawatan?')} <Link href={publicLink(lang)} className="inline-flex min-h-11 items-center font-semibold text-wine underline underline-offset-3">{t('Request a group booking', 'Mohon tempahan berkumpulan')}</Link></p>
        </div>
      </section>
      <MuseumImage t={t} />
    </div>
    <footer className="mx-auto flex max-w-[1450px] flex-wrap justify-between gap-2 px-5 py-5 text-sm text-muted sm:px-9 lg:px-12"><span>GVMS · {t('Museum Operations', 'Operasi Muzium')}</span><span>{t('Malaysia · MYT (UTC+8)', 'Malaysia · MYT (UTC+8)')}</span></footer>
  </main>
}

export function BookingForm({ t, lang, done, onCancel }: { t: T; lang: Lang; done?: (reference: string) => void; onCancel?: () => void }) {
  const [guided, setGuided] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [reference, setReference] = useState('')
  const [today, setToday] = useState('')
  useEffect(() => { setToday(localDay()) }, [])
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const f = new FormData(event.currentTarget)
    setBusy(true); setError('')
    const result = await send({ ...Object.fromEntries(f), action: 'request', students: Number(f.get('students')), guardians: Number(f.get('guardians')), duration: Number(f.get('duration')), guided })
    setBusy(false)
    if (result.error) setError(result.error)
    else if (result.reference) { setReference(result.reference); done?.(result.reference) }
  }
  if (reference) return <div className="grid gap-4 py-5" role="status">
    <span className="grid size-11 place-items-center rounded-full bg-[#e3eadc] text-[#35573c]"><Icon name="check" /></span>
    <h2 className="font-serif text-3xl">{t('Request received', 'Permohonan diterima')}</h2>
    <p className="text-sm leading-6 text-muted">{t('Keep this reference for your records. Your visit is pending until museum staff confirm it.', 'Simpan nombor rujukan ini. Lawatan anda masih menunggu pengesahan kakitangan muzium.')}</p>
    <p className="rounded border border-line bg-paper p-3 font-mono text-sm font-semibold">{reference}</p>
    <button className={`${secondary} justify-self-start`} onClick={() => { setReference(''); setGuided(true) }}>{t('Make another request', 'Buat permohonan lain')}</button>
  </div>
  const inputs = [
    ['groupName', t('School or organisation', 'Sekolah atau organisasi'), 'text', 180],
    ['bookerFullName', t('Contact name', 'Nama pegawai untuk dihubungi'), 'text', 120],
    ['email', t('Email', 'E-mel'), 'email', 254],
    ['phone', t('Phone number', 'Nombor telefon'), 'tel', 30],
  ] as const
  return <form onSubmit={submit} className="grid gap-5" lang={lang === 'ms' ? 'ms-MY' : 'en-MY'}>
    <div className="grid gap-4 sm:grid-cols-2">
      {inputs.map(([name, label, type, max]) => <Field key={name} label={label}><input className={control} name={name} type={type} maxLength={max} minLength={name === 'phone' ? 7 : 2} required /></Field>)}
      <Field label={t('Visit date', 'Tarikh lawatan')}><input className={control} type="date" name="day" min={today || undefined} required /></Field>
      <Field label={t('Start time (MYT)', 'Waktu mula (MYT)')}><input className={control} type="time" name="time" defaultValue="10:00" required /></Field>
      <Field label={t('Students', 'Pelajar')}><input className={control} name="students" type="number" min="1" max="10000" required /></Field>
      <Field label={t('Teachers / guardians', 'Guru / penjaga')}><input className={control} name="guardians" type="number" min="0" max="10000" defaultValue="0" required /></Field>
      <Field label={t('Visit duration', 'Tempoh lawatan')}><select className={control} name="duration" defaultValue="60">{[30, 45, 60, 90, 120, 150, 180].map(n => <option key={n} value={n}>{n} {t('minutes', 'minit')}</option>)}</select></Field>
      <Field label={t('Tour type', 'Jenis lawatan')}><select className={control} value={guided ? 'guided' : 'self'} onChange={e => setGuided(e.target.value === 'guided')}><option value="guided">{t('Guided tour', 'Lawatan berpandu')}</option><option value="self">{t('Self-guided', 'Lawatan kendiri')}</option></select></Field>
      {guided && <Field label={t('Tour language', 'Bahasa lawatan')}><select className={control} name="language" defaultValue={lang === 'ms' ? 'Bahasa Melayu' : 'English'}><option value="English">{t('English', 'Bahasa Inggeris')}</option><option>Bahasa Melayu</option></select></Field>}
      <Field label={t('Programme', 'Program')}><select className={control} name="program"><option value="">{t('General admission', 'Kemasukan umum')}</option>{programmes.map((p, i) => <option key={p} value={p}>{t(p, ['Lawatan Sorotan Muzium', 'Bengkel Detektif Seni', 'Penerokaan Warisan', 'Bicara Kurator', 'Makmal Studio Kreatif'][i])}</option>)}</select></Field>
      <Field label="BIMP"><select className={control} name="bimp">{bimpOptions.map((p, i) => <option key={p} value={p}>{t(p, ['Tiada', 'BIMP: Melihat Kisah', 'BIMP: Dunia Bahan', 'BIMP: Pencipta Masa Depan'][i])}</option>)}</select></Field>
    </div>
    <Field label={t('Additional requests (optional)', 'Permintaan tambahan (pilihan)')}><textarea name="notes" rows={3} maxLength={2000} className={control} /></Field>
    {error && <p role="alert" className="text-sm font-medium text-wine">{errorText(error, t)}</p>}
    <div className="flex flex-wrap items-center gap-3">
      <button className={primary} disabled={busy}>{busy ? t('Submitting…', 'Sedang menghantar…') : t('Submit booking request', 'Hantar permohonan tempahan')}<Icon name="arrow" size={16} /></button>
      {onCancel && <button type="button" className={secondary} onClick={onCancel}>{t('Cancel', 'Batal')}</button>}
    </div>
  </form>
}
export function PublicBooking() {
  const { t, lang, change } = useLanguage()
  return <main className="min-h-screen bg-paper text-ink">
    <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-6 sm:px-8"><Brand t={t} /><div className="flex items-center gap-3"><Link href="/" className={secondary}>{t('Staff sign-in', 'Log masuk kakitangan')}</Link><LanguageSwitch lang={lang} change={change} /></div></header>
    <div className="mx-auto grid max-w-6xl gap-5 px-5 pb-12 sm:px-8 lg:grid-cols-[.8fr_1.4fr]">
      <aside className="flex flex-col border border-line bg-panel">
        <div className="p-6 sm:p-8"><p className={eyebrow}>{t('Museum visits', 'Lawatan muzium')}</p><h1 className="mt-4 font-serif text-4xl tracking-tight">{t('Plan a group visit', 'Rancang lawatan berkumpulan')}</h1><p className="mt-4 text-sm leading-6 text-muted">{t('Tell us about your group and preferred visit time. Our team will review your request before confirming.', 'Beritahu kami tentang kumpulan anda dan waktu pilihan. Pasukan kami akan menyemak permohonan sebelum mengesahkannya.')}</p><p className="mt-4 text-sm font-bold text-wine">{t('RM10 per student', 'RM10 bagi setiap pelajar')}</p></div>
        <MuseumImage t={t} spotlight />
      </aside>
      <section className="border border-line bg-panel p-5 sm:p-8"><h2 className="mb-6 font-serif text-2xl">{t('Group booking request', 'Permohonan tempahan berkumpulan')}</h2><BookingForm t={t} lang={lang} /></section>
    </div>
  </main>
}
