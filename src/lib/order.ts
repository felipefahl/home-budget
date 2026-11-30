import type { Entry } from '../types'

type Sortable = Pick<Entry, 'id' | 'account_id' | 'date' | 'purchase_date' | 'installment_no' | 'created_at'>

const cmp = (a: string | number, b: string | number) => (a < b ? -1 : a > b ? 1 : 0)

/**
 * List order for entries, fully deterministic.
 * Newest `date` first. On a shared date, plain entries come first (newest entered first), then card
 * purchases (rows with `purchase_date`) grouped by card and read like the printed statement:
 * oldest purchase first, so "Loja X 3/10" sits at its original purchase day.
 */
export function compareEntries(a: Sortable, b: Sortable): number {
  const byDate = cmp(b.date, a.date)
  if (byDate) return byDate
  const aCard = a.purchase_date != null, bCard = b.purchase_date != null
  if (aCard !== bCard) return aCard ? 1 : -1
  if (aCard && bCard) {
    return cmp(a.account_id, b.account_id)
      || cmp(a.purchase_date!, b.purchase_date!)
      || cmp(a.created_at ?? '', b.created_at ?? '')
      || cmp(a.installment_no ?? 0, b.installment_no ?? 0)
      || cmp(a.id, b.id)
  }
  return cmp(b.created_at ?? '', a.created_at ?? '') || cmp(a.id, b.id)
}
