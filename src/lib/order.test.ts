import { expect, test } from 'vitest'
import { compareEntries } from './order'
import type { Entry } from '../types'

let n = 0
const e = (p: Partial<Entry>): Entry => ({
  id: `id-${String(++n).padStart(3, '0')}`, kind: 'expense', account_id: 'bank', amount_cents: -100, date: '2026-11-10',
  category_id: null, description: '', tags: [], group_id: null, installment_no: null, installment_count: null,
  purchase_date: null, recurrence_id: null, status: 'confirmed', created_by: null, deleted_at: null,
  created_at: '2026-11-01T10:00:00Z', ...p,
})
const sorted = (xs: Entry[]) => [...xs].sort(compareEntries).map(x => x.description)
const shuffle = <T,>(xs: T[]) => [xs[2], xs[0], xs[3], xs[1], ...xs.slice(4)]

test('newest date first, whatever the purchase date', () => {
  const xs = [
    e({ description: 'old bill', date: '2026-10-10', purchase_date: '2026-09-20', account_id: 'card' }),
    e({ description: 'new bill', date: '2026-11-10', purchase_date: '2026-09-01', account_id: 'card' }),
    e({ description: 'bank', date: '2026-10-15' }),
  ]
  expect(sorted(xs)).toEqual(['new bill', 'bank', 'old bill'])
})

test('a bill reads like the statement: oldest purchase first, installments at their original day', () => {
  const xs = [
    e({ description: 'late purchase', account_id: 'card', purchase_date: '2026-10-20' }),
    e({ description: 'Loja X 3/10', account_id: 'card', purchase_date: '2026-08-05', installment_no: 3, installment_count: 10 }),
    e({ description: 'mid purchase', account_id: 'card', purchase_date: '2026-10-02' }),
  ]
  expect(sorted(xs)).toEqual(['Loja X 3/10', 'mid purchase', 'late purchase'])
})

test('two cards with the same due date form separate blocks', () => {
  const xs = [
    e({ description: 'B1', account_id: 'card-b', purchase_date: '2026-10-01' }),
    e({ description: 'A2', account_id: 'card-a', purchase_date: '2026-10-05' }),
    e({ description: 'B2', account_id: 'card-b', purchase_date: '2026-10-03' }),
    e({ description: 'A1', account_id: 'card-a', purchase_date: '2026-10-02' }),
  ]
  expect(sorted(xs)).toEqual(['A1', 'A2', 'B1', 'B2'])
})

test('same purchase day goes by entry time, then id; order is stable for any input order', () => {
  const xs = [
    e({ description: 'second', account_id: 'card', purchase_date: '2026-10-02', created_at: '2026-10-02T12:00:00Z' }),
    e({ description: 'first', account_id: 'card', purchase_date: '2026-10-02', created_at: '2026-10-02T09:00:00Z' }),
    e({ description: 'tie-a', account_id: 'card', purchase_date: '2026-10-02', created_at: '2026-10-02T15:00:00Z', id: 'a' }),
    e({ description: 'tie-b', account_id: 'card', purchase_date: '2026-10-02', created_at: '2026-10-02T15:00:00Z', id: 'b' }),
  ]
  const expected = ['first', 'second', 'tie-a', 'tie-b']
  expect(sorted(xs)).toEqual(expected)
  expect(sorted([...xs].reverse())).toEqual(expected)
  expect(sorted(shuffle(xs))).toEqual(expected)
})

test('on a shared date, plain entries come before card rows, newest entered first', () => {
  const xs = [
    e({ description: 'card', account_id: 'card', purchase_date: '2026-10-01' }),
    e({ description: 'bank old', created_at: '2026-11-01T08:00:00Z' }),
    e({ description: 'bank new', created_at: '2026-11-02T08:00:00Z' }),
  ]
  expect(sorted(xs)).toEqual(['bank new', 'bank old', 'card'])
})

test('missing created_at falls back to id without throwing', () => {
  const xs = [
    e({ description: 'z', id: 'z', account_id: 'card', purchase_date: '2026-10-01', created_at: undefined }),
    e({ description: 'a', id: 'a', account_id: 'card', purchase_date: '2026-10-01', created_at: undefined }),
  ]
  expect(sorted(xs)).toEqual(['a', 'z'])
})
