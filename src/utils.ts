import type { Bill, BillFrequency, Expense } from './types'

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
export const fmtMoney = (n: number) => usd.format(n)

export const todayStr = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const monthKey = (dateStr: string) => dateStr.slice(0, 7) // YYYY-MM

export const currentMonthKey = () => todayStr().slice(0, 7)

export function fmtDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
}

/** Days from today until dateStr; negative = past. */
export function daysUntil(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number)
  const target = new Date(y, m - 1, d)
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((target.getTime() - today.getTime()) / 86400000)
}

export function advanceDueDate(dateStr: string, freq: BillFrequency): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  if (freq === 'weekly') date.setDate(date.getDate() + 7)
  else if (freq === 'monthly') date.setMonth(date.getMonth() + 1)
  else date.setFullYear(date.getFullYear() + 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function billStatus(bill: Bill): { label: string; kind: 'overdue' | 'soon' | 'ok' } {
  const days = daysUntil(bill.nextDue)
  if (days < 0) return { label: `Overdue by ${-days} day${days === -1 ? '' : 's'}`, kind: 'overdue' }
  if (days === 0) return { label: 'Due today', kind: 'soon' }
  if (days <= 7) return { label: `Due in ${days} day${days === 1 ? '' : 's'}`, kind: 'soon' }
  return { label: `Due ${fmtDate(bill.nextDue)}`, kind: 'ok' }
}

export function downloadCsv(filename: string, rows: string[][]) {
  const escape = (cell: string) =>
    /[",\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell
  const csv = rows.map((r) => r.map(escape).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/** Sum expenses per category for a given month key (YYYY-MM). */
export function spendByCategoryForMonth(expenses: Expense[], month: string): Map<string, number> {
  const map = new Map<string, number>()
  for (const e of expenses) {
    if (monthKey(e.date) !== month) continue
    map.set(e.categoryId, (map.get(e.categoryId) ?? 0) + e.amount)
  }
  return map
}
