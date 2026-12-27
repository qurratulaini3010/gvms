import assert from 'node:assert/strict'
import { test } from 'node:test'
import { liveAlerts, localDay, money, report } from '../src/lib/gvms.ts'

function visit(id, overrides = {}) {
  return {
    id, groupName: `School ${id}`, dateOfVisit: '2027-02-01T00:00:00.000Z',
    timeOfVisit: '09:00', durationMinutes: 60, status: 'confirmed', guide: 'guide-a',
    studentCount: 20, teacherGuardianCount: 3,
    createdAt: '2027-01-20T02:00:00.000Z', updatedAt: '2027-01-25T02:00:00.000Z',
    ...overrides,
  }
}

test('visit dates roll over at midnight in Malaysia', () => {
  assert.equal(localDay(new Date('2027-01-31T15:59:59Z')), '2027-01-31')
  assert.equal(localDay(new Date('2027-01-31T16:00:00Z')), '2027-02-01')
})

test('monthly fees include only confirmed and completed students at RM10 each', () => {
  const summary = report([
    visit('a'), visit('b', { status: 'completed', studentCount: 10 }),
    visit('c', { status: 'pending' }), visit('d', { status: 'cancelled' }),
    visit('e', { dateOfVisit: '2027-03-01T00:00:00.000Z' }),
  ], '2027-02')
  assert.deepEqual(summary.rows.map(b => b.id), ['a', 'b'])
  assert.equal(summary.students, 30)
  assert.equal(summary.visitors, 36)
  assert.equal(summary.total, 300)
  assert.match(money(summary.total, 'en'), /^RM\s*300$/)
  assert.match(money(summary.total, 'ms'), /^RM\s*300$/)
})

test('alerts distinguish shared guides from other time overlaps and exclude back-to-back visits', () => {
  const alerts = liveAlerts([
    visit('a'), visit('b', { timeOfVisit: '09:30', durationMinutes: 30 }),
    visit('c', { timeOfVisit: '09:45', durationMinutes: 15, guide: 'guide-b' }),
    visit('d', { timeOfVisit: '10:00' }), visit('e', { timeOfVisit: '09:05', status: 'cancelled' }),
    visit('f', { dateOfVisit: '2027-01-31T00:00:00.000Z', status: 'pending' }),
  ], '2027-02-01')
  assert.deepEqual(alerts.filter(a => a.kind === 'guide' || a.kind === 'time').map(a => a.key), ['guide:a:b', 'time:a:c', 'time:b:c'])
  assert.ok(alerts.some(a => a.key === 'pending:f'))
  assert.ok(alerts.some(a => a.key === 'upcoming:a:2027-02-01'))
})
