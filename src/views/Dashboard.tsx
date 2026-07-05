import { useMemo } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { accountBalance, useStore } from '../store'
import {
  billStatus,
  currentMonthKey,
  daysUntil,
  fmtDate,
  fmtMoney,
  monthLabel,
  spendByCategoryForMonth,
} from '../utils'

export default function Dashboard({ onNavigate }: { onNavigate: (view: string) => void }) {
  const { state } = useStore()
  const { accounts, categories, expenses, budgets, bills } = state

  const month = currentMonthKey()
  const spend = spendByCategoryForMonth(expenses, month)
  const monthTotal = [...spend.values()].reduce((s, v) => s + v, 0)

  const netWorth = accounts.reduce((sum, a) => {
    const bal = accountBalance(state, a.id)
    return a.type === 'credit' ? sum - bal : sum + bal
  }, 0)

  const budgetAlerts = budgets
    .map((b) => {
      const cat = categories.find((c) => c.id === b.categoryId)
      const spent = spend.get(b.categoryId) ?? 0
      const pct = (spent / b.monthlyLimit) * 100
      return { cat, spent, limit: b.monthlyLimit, pct }
    })
    .filter((a) => a.cat && a.pct >= 80)
    .sort((a, b) => b.pct - a.pct)

  const upcomingBills = bills
    .filter((b) => daysUntil(b.nextDue) <= 14)
    .sort((a, b) => a.nextDue.localeCompare(b.nextDue))

  const recent = [...expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6)

  const pieData = useMemo(
    () =>
      categories
        .map((c) => ({ name: c.name, value: spend.get(c.id) ?? 0, color: c.color }))
        .filter((d) => d.value > 0)
        .sort((a, b) => b.value - a.value),
    [categories, spend],
  )

  return (
    <div className="page">
      <div className="page-header">
        <h1>Dashboard</h1>
        <span className="muted">{monthLabel(month)}</span>
      </div>

      <div className="stat-row">
        <div className="card stat">
          <div className="stat-label">Net across accounts</div>
          <div className={`stat-value ${netWorth < 0 ? 'neg' : ''}`}>{fmtMoney(netWorth)}</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Spent this month</div>
          <div className="stat-value">{fmtMoney(monthTotal)}</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Bills due in 14 days</div>
          <div className="stat-value">{upcomingBills.length}</div>
        </div>
      </div>

      {(budgetAlerts.length > 0 || upcomingBills.some((b) => daysUntil(b.nextDue) < 0)) && (
        <div className="card alert-card">
          <h2>Needs attention</h2>
          <ul className="alert-list">
            {upcomingBills
              .filter((b) => daysUntil(b.nextDue) < 0)
              .map((b) => (
                <li key={b.id}>
                  <span className="badge over">Overdue</span> {b.name} — {fmtMoney(b.amount)} was
                  due {fmtDate(b.nextDue)}
                  <button className="btn small link" onClick={() => onNavigate('bills')}>
                    View
                  </button>
                </li>
              ))}
            {budgetAlerts.map((a) => (
              <li key={a.cat!.id}>
                <span className={`badge ${a.pct >= 100 ? 'over' : 'warn'}`}>
                  {a.pct >= 100 ? 'Over budget' : `${Math.round(a.pct)}%`}
                </span>{' '}
                {a.cat!.name} — {fmtMoney(a.spent)} of {fmtMoney(a.limit)}
                <button className="btn small link" onClick={() => onNavigate('budgets')}>
                  View
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="dash-grid">
        <div className="card">
          <h2>Accounts</h2>
          {accounts.length === 0 ? (
            <p className="empty">No accounts yet.</p>
          ) : (
            <ul className="mini-list">
              {accounts.map((a) => {
                const bal = accountBalance(state, a.id)
                return (
                  <li key={a.id}>
                    <span>{a.name}</span>
                    <span className={`strong ${a.type === 'credit' && bal > 0 ? 'neg' : ''}`}>
                      {a.type === 'credit' && bal > 0 ? `−${fmtMoney(bal)}` : fmtMoney(bal)}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="card">
          <h2>This month by category</h2>
          {pieData.length === 0 ? (
            <p className="empty">No spending yet this month.</p>
          ) : (
            <div className="dash-pie">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75}>
                    {pieData.map((d) => (
                      <Cell key={d.name} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => fmtMoney(Number(v))} />
                </PieChart>
              </ResponsiveContainer>
              <ul className="mini-list">
                {pieData.slice(0, 5).map((d) => (
                  <li key={d.name}>
                    <span className="cat-chip">
                      <span className="dot" style={{ background: d.color }} />
                      {d.name}
                    </span>
                    <span className="strong">{fmtMoney(d.value)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="card">
          <h2>Upcoming bills</h2>
          {upcomingBills.length === 0 ? (
            <p className="empty">Nothing due in the next two weeks.</p>
          ) : (
            <ul className="mini-list">
              {upcomingBills.map((b) => {
                const status = billStatus(b)
                return (
                  <li key={b.id}>
                    <span>
                      {b.name}
                      <span
                        className={`badge inline ${status.kind === 'overdue' ? 'over' : status.kind === 'soon' ? 'warn' : 'ok'}`}
                      >
                        {status.label}
                      </span>
                    </span>
                    <span className="strong">{fmtMoney(b.amount)}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="card">
          <h2>Recent expenses</h2>
          {recent.length === 0 ? (
            <p className="empty">
              Nothing logged yet.{' '}
              <button className="btn small link" onClick={() => onNavigate('expenses')}>
                Log your first expense
              </button>
            </p>
          ) : (
            <ul className="mini-list">
              {recent.map((e) => {
                const cat = categories.find((c) => c.id === e.categoryId)
                return (
                  <li key={e.id}>
                    <span className="cat-chip">
                      <span className="dot" style={{ background: cat?.color }} />
                      {e.note || cat?.name || 'Expense'}
                      <span className="muted small-text"> · {fmtDate(e.date)}</span>
                    </span>
                    <span className="strong">{fmtMoney(e.amount)}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
