import { useState, type FormEvent } from 'react'
import { useStore } from '../store'
import type { Bill, BillFrequency } from '../types'
import { advanceDueDate, billStatus, fmtMoney, todayStr } from '../utils'

const FREQ_LABELS: Record<BillFrequency, string> = {
  weekly: 'Weekly',
  monthly: 'Monthly',
  yearly: 'Yearly',
}

interface FormValues {
  name: string
  amount: string
  categoryId: string
  accountId: string
  frequency: BillFrequency
  nextDue: string
}

export default function Bills() {
  const { state, dispatch } = useStore()
  const { bills, categories, accounts } = state

  const emptyForm = (): FormValues => ({
    name: '',
    amount: '',
    categoryId: categories.find((c) => c.id === 'cat-subscriptions')?.id ?? categories[0]?.id ?? '',
    accountId: accounts[0]?.id ?? '',
    frequency: 'monthly',
    nextDue: todayStr(),
  })

  const [form, setForm] = useState<FormValues>(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)

  const sorted = [...bills].sort((a, b) => a.nextDue.localeCompare(b.nextDue))
  const monthlyTotal = bills.reduce((sum, b) => {
    if (b.frequency === 'weekly') return sum + b.amount * 4.33
    if (b.frequency === 'yearly') return sum + b.amount / 12
    return sum + b.amount
  }, 0)

  function handleSubmit(ev: FormEvent) {
    ev.preventDefault()
    const amount = parseFloat(form.amount)
    const name = form.name.trim()
    if (!name || !amount || amount <= 0 || !form.nextDue) return
    const payload = {
      name,
      amount,
      categoryId: form.categoryId,
      accountId: form.accountId,
      frequency: form.frequency,
      nextDue: form.nextDue,
    }
    if (editingId) {
      dispatch({ type: 'updateBill', bill: { ...payload, id: editingId } })
      setEditingId(null)
    } else {
      dispatch({ type: 'addBill', bill: payload })
    }
    setForm(emptyForm())
  }

  function startEdit(b: Bill) {
    setEditingId(b.id)
    setForm({
      name: b.name,
      amount: String(b.amount),
      categoryId: b.categoryId,
      accountId: b.accountId,
      frequency: b.frequency,
      nextDue: b.nextDue,
    })
  }

  function markPaid(b: Bill) {
    dispatch({
      type: 'payBill',
      billId: b.id,
      paidDate: todayStr(),
      nextDue: advanceDueDate(b.nextDue, b.frequency),
    })
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Recurring Bills</h1>
        {bills.length > 0 && (
          <span className="muted">≈ {fmtMoney(monthlyTotal)} / month</span>
        )}
      </div>

      <form className="card form-card" onSubmit={handleSubmit}>
        <h2>{editingId ? 'Edit bill' : 'Add a bill or subscription'}</h2>
        <div className="form-grid">
          <label>
            Name
            <input
              type="text"
              placeholder="e.g. Netflix, Rent"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </label>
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
            Pay from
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
            Frequency
            <select
              value={form.frequency}
              onChange={(e) => setForm({ ...form, frequency: e.target.value as BillFrequency })}
            >
              {Object.entries(FREQ_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Next due date
            <input
              type="date"
              value={form.nextDue}
              onChange={(e) => setForm({ ...form, nextDue: e.target.value })}
              required
            />
          </label>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn primary">
            {editingId ? 'Save changes' : 'Add bill'}
          </button>
          {editingId && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                setEditingId(null)
                setForm(emptyForm())
              }}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {sorted.length === 0 ? (
        <div className="card">
          <p className="empty">No recurring bills yet. Add rent, subscriptions, utilities…</p>
        </div>
      ) : (
        <div className="bill-list">
          {sorted.map((b) => {
            const status = billStatus(b)
            const cat = categories.find((c) => c.id === b.categoryId)
            const acc = accounts.find((a) => a.id === b.accountId)
            return (
              <div className={`card bill-card ${status.kind}`} key={b.id}>
                <div className="bill-main">
                  <div>
                    <div className="strong">{b.name}</div>
                    <div className="muted small-text">
                      {FREQ_LABELS[b.frequency]} · {cat?.name ?? '—'} · {acc?.name ?? '—'}
                    </div>
                  </div>
                  <div className="bill-amount">{fmtMoney(b.amount)}</div>
                </div>
                <div className="bill-footer">
                  <span className={`badge ${status.kind === 'overdue' ? 'over' : status.kind === 'soon' ? 'warn' : 'ok'}`}>
                    {status.label}
                  </span>
                  <div className="row-actions">
                    <button className="btn small primary" onClick={() => markPaid(b)}>
                      Mark paid
                    </button>
                    <button className="btn small" onClick={() => startEdit(b)}>
                      Edit
                    </button>
                    <button
                      className="btn small danger"
                      onClick={() => dispatch({ type: 'deleteBill', id: b.id })}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
