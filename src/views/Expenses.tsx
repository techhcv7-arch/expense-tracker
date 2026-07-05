import { useMemo, useState, type FormEvent } from 'react'
import { useStore } from '../store'
import type { Expense } from '../types'
import { fmtDate, fmtMoney, monthKey, monthLabel, todayStr } from '../utils'

interface FormValues {
  amount: string
  categoryId: string
  accountId: string
  date: string
  note: string
}

const emptyForm = (categoryId: string, accountId: string): FormValues => ({
  amount: '',
  categoryId,
  accountId,
  date: todayStr(),
  note: '',
})

export default function Expenses() {
  const { state, dispatch } = useStore()
  const { expenses, categories, accounts } = state

  const [form, setForm] = useState<FormValues>(() =>
    emptyForm(categories[0]?.id ?? '', accounts[0]?.id ?? ''),
  )
  const [editingId, setEditingId] = useState<string | null>(null)
  const [filterMonth, setFilterMonth] = useState('all')
  const [filterCategory, setFilterCategory] = useState('all')
  const [filterAccount, setFilterAccount] = useState('all')

  const months = useMemo(() => {
    const set = new Set(expenses.map((e) => monthKey(e.date)))
    return [...set].sort().reverse()
  }, [expenses])

  const visible = useMemo(
    () =>
      expenses
        .filter((e) => filterMonth === 'all' || monthKey(e.date) === filterMonth)
        .filter((e) => filterCategory === 'all' || e.categoryId === filterCategory)
        .filter((e) => filterAccount === 'all' || e.accountId === filterAccount)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [expenses, filterMonth, filterCategory, filterAccount],
  )

  const visibleTotal = visible.reduce((sum, e) => sum + e.amount, 0)

  const catById = (id: string) => categories.find((c) => c.id === id)
  const accById = (id: string) => accounts.find((a) => a.id === id)

  function handleSubmit(ev: FormEvent) {
    ev.preventDefault()
    const amount = parseFloat(form.amount)
    if (!amount || amount <= 0 || !form.categoryId || !form.accountId || !form.date) return
    const payload = {
      amount,
      categoryId: form.categoryId,
      accountId: form.accountId,
      date: form.date,
      note: form.note.trim(),
    }
    if (editingId) {
      dispatch({ type: 'updateExpense', expense: { ...payload, id: editingId } })
      setEditingId(null)
    } else {
      dispatch({ type: 'addExpense', expense: payload })
    }
    setForm(emptyForm(form.categoryId, form.accountId))
  }

  function startEdit(e: Expense) {
    setEditingId(e.id)
    setForm({
      amount: String(e.amount),
      categoryId: e.categoryId,
      accountId: e.accountId,
      date: e.date,
      note: e.note,
    })
  }

  function cancelEdit() {
    setEditingId(null)
    setForm(emptyForm(categories[0]?.id ?? '', accounts[0]?.id ?? ''))
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Expenses</h1>
      </div>

      <form className="card form-card" onSubmit={handleSubmit}>
        <h2>{editingId ? 'Edit expense' : 'Log an expense'}</h2>
        <div className="form-grid">
          <label>
            Amount
            <input
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              required
            />
          </label>
          <label>
            Category
            <select
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Account
            <select
              value={form.accountId}
              onChange={(e) => setForm({ ...form, accountId: e.target.value })}
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Date
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              required
            />
          </label>
          <label className="span-2">
            Note
            <input
              type="text"
              placeholder="Optional note"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
            />
          </label>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn primary">
            {editingId ? 'Save changes' : 'Add expense'}
          </button>
          {editingId && (
            <button type="button" className="btn" onClick={cancelEdit}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="card">
        <div className="list-header">
          <h2>History</h2>
          <div className="filters">
            <select value={filterMonth} onChange={(e) => setFilterMonth(e.target.value)}>
              <option value="all">All months</option>
              {months.map((m) => (
                <option key={m} value={m}>
                  {monthLabel(m)}
                </option>
              ))}
            </select>
            <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select value={filterAccount} onChange={(e) => setFilterAccount(e.target.value)}>
              <option value="all">All accounts</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {visible.length === 0 ? (
          <p className="empty">No expenses match. Log your first one above.</p>
        ) : (
          <>
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Account</th>
                  <th>Note</th>
                  <th className="num">Amount</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((e) => {
                  const cat = catById(e.categoryId)
                  return (
                    <tr key={e.id}>
                      <td className="nowrap">{fmtDate(e.date)}</td>
                      <td>
                        <span className="cat-chip">
                          <span className="dot" style={{ background: cat?.color }} />
                          {cat?.name ?? 'Unknown'}
                        </span>
                      </td>
                      <td>{accById(e.accountId)?.name ?? '—'}</td>
                      <td className="muted">{e.note || '—'}</td>
                      <td className="num strong">{fmtMoney(e.amount)}</td>
                      <td className="row-actions">
                        <button className="btn small" onClick={() => startEdit(e)}>
                          Edit
                        </button>
                        <button
                          className="btn small danger"
                          onClick={() => dispatch({ type: 'deleteExpense', id: e.id })}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4} className="strong">
                    Total ({visible.length})
                  </td>
                  <td className="num strong">{fmtMoney(visibleTotal)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </>
        )}
      </div>
    </div>
  )
}
