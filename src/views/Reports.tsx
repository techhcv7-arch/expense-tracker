import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useStore } from '../store'
import { downloadCsv, fmtMoney, monthKey, monthLabel, todayStr } from '../utils'

type Period = 'thisMonth' | 'lastMonth' | 'last3' | 'thisYear' | 'all'

const PERIOD_LABELS: Record<Period, string> = {
  thisMonth: 'This month',
  lastMonth: 'Last month',
  last3: 'Last 3 months',
  thisYear: 'This year',
  all: 'All time',
}

function periodBounds(period: Period): { from: string; to: string } {
  const now = new Date()
  const y = now.getFullYear()
  const m = now.getMonth()
  const key = (yy: number, mm: number) =>
    `${yy}-${String(mm + 1).padStart(2, '0')}`
  switch (period) {
    case 'thisMonth':
      return { from: `${key(y, m)}-01`, to: todayStr() }
    case 'lastMonth': {
      const d = new Date(y, m - 1, 1)
      const last = new Date(y, m, 0).getDate()
      return {
        from: `${key(d.getFullYear(), d.getMonth())}-01`,
        to: `${key(d.getFullYear(), d.getMonth())}-${String(last).padStart(2, '0')}`,
      }
    }
    case 'last3': {
      const d = new Date(y, m - 2, 1)
      return { from: `${key(d.getFullYear(), d.getMonth())}-01`, to: todayStr() }
    }
    case 'thisYear':
      return { from: `${y}-01-01`, to: todayStr() }
    case 'all':
      return { from: '0000-01-01', to: '9999-12-31' }
  }
}

export default function Reports() {
  const { state } = useStore()
  const { expenses, categories, accounts } = state
  const [period, setPeriod] = useState<Period>('thisMonth')

  const { from, to } = periodBounds(period)
  const filtered = useMemo(
    () => expenses.filter((e) => e.date >= from && e.date <= to),
    [expenses, from, to],
  )
  const total = filtered.reduce((s, e) => s + e.amount, 0)

  const byCategory = useMemo(() => {
    const map = new Map<string, number>()
    for (const e of filtered) map.set(e.categoryId, (map.get(e.categoryId) ?? 0) + e.amount)
    return categories
      .map((c) => ({ name: c.name, value: map.get(c.id) ?? 0, color: c.color }))
      .filter((d) => d.value > 0)
      .sort((a, b) => b.value - a.value)
  }, [filtered, categories])

  const byAccount = useMemo(() => {
    const map = new Map<string, number>()
    for (const e of filtered) map.set(e.accountId, (map.get(e.accountId) ?? 0) + e.amount)
    return accounts
      .map((a) => ({ name: a.name, value: map.get(a.id) ?? 0 }))
      .filter((d) => d.value > 0)
      .sort((a, b) => b.value - a.value)
  }, [filtered, accounts])

  // Trend always shows the last 6 months regardless of period, so the shape is stable.
  const trend = useMemo(() => {
    const now = new Date()
    const keys: string[] = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
    }
    const map = new Map<string, number>()
    for (const e of expenses) map.set(monthKey(e.date), (map.get(monthKey(e.date)) ?? 0) + e.amount)
    return keys.map((k) => ({ month: monthLabel(k), total: Math.round((map.get(k) ?? 0) * 100) / 100 }))
  }, [expenses])

  function exportExpenses() {
    const rows: string[][] = [['Date', 'Category', 'Account', 'Note', 'Amount']]
    for (const e of [...filtered].sort((a, b) => a.date.localeCompare(b.date))) {
      rows.push([
        e.date,
        categories.find((c) => c.id === e.categoryId)?.name ?? 'Unknown',
        accounts.find((a) => a.id === e.accountId)?.name ?? 'Unknown',
        e.note,
        e.amount.toFixed(2),
      ])
    }
    downloadCsv(`expenses-${period}-${todayStr()}.csv`, rows)
  }

  function exportSummary() {
    const rows: string[][] = [['Category', 'Total', 'Share']]
    for (const d of byCategory) {
      rows.push([d.name, d.value.toFixed(2), `${((d.value / total) * 100).toFixed(1)}%`])
    }
    rows.push(['Total', total.toFixed(2), '100%'])
    downloadCsv(`summary-${period}-${todayStr()}.csv`, rows)
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Reports</h1>
        <div className="filters">
          <select value={period} onChange={(e) => setPeriod(e.target.value as Period)}>
            {Object.entries(PERIOD_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <button className="btn" onClick={exportExpenses} disabled={filtered.length === 0}>
            Export expenses CSV
          </button>
          <button className="btn" onClick={exportSummary} disabled={filtered.length === 0}>
            Export summary CSV
          </button>
        </div>
      </div>

      <div className="stat-row">
        <div className="card stat">
          <div className="stat-label">Total spent · {PERIOD_LABELS[period]}</div>
          <div className="stat-value">{fmtMoney(total)}</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Transactions</div>
          <div className="stat-value">{filtered.length}</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Top category</div>
          <div className="stat-value">{byCategory[0]?.name ?? '—'}</div>
        </div>
      </div>

      {filtered.length === 0 && expenses.length === 0 ? (
        <div className="card">
          <p className="empty">Log some expenses and your reports will appear here.</p>
        </div>
      ) : (
        <>
          <div className="chart-row">
            <div className="card chart-card">
              <h2>Spending by category</h2>
              {byCategory.length === 0 ? (
                <p className="empty">Nothing in this period.</p>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={byCategory}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={2}
                    >
                      {byCategory.map((d) => (
                        <Cell key={d.name} fill={d.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => fmtMoney(Number(v))} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="card chart-card">
              <h2>Monthly trend (last 6 months)</h2>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={trend}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => fmtMoney(Number(v))} />
                  <Bar dataKey="total" fill="#4263eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <h2>Account breakdown · {PERIOD_LABELS[period]}</h2>
            {byAccount.length === 0 ? (
              <p className="empty">Nothing in this period.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Account</th>
                    <th className="num">Spent</th>
                    <th className="num">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {byAccount.map((a) => (
                    <tr key={a.name}>
                      <td>{a.name}</td>
                      <td className="num strong">{fmtMoney(a.value)}</td>
                      <td className="num muted">{((a.value / total) * 100).toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  )
}
