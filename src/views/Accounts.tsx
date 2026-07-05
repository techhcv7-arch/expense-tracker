import { useState, type FormEvent } from 'react'
import { accountBalance, useStore } from '../store'
import type { Account, AccountType } from '../types'
import { fmtMoney } from '../utils'

const TYPE_LABELS: Record<AccountType, string> = {
  checking: 'Checking',
  savings: 'Savings',
  credit: 'Credit Card',
  cash: 'Cash',
}

interface FormValues {
  name: string
  type: AccountType
  startingBalance: string
}

const emptyForm: FormValues = { name: '', type: 'checking', startingBalance: '' }

export default function Accounts() {
  const { state, dispatch } = useStore()
  const [form, setForm] = useState<FormValues>(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)

  function handleSubmit(ev: FormEvent) {
    ev.preventDefault()
    const name = form.name.trim()
    if (!name) return
    const startingBalance = parseFloat(form.startingBalance) || 0
    if (editingId) {
      dispatch({
        type: 'updateAccount',
        account: { id: editingId, name, type: form.type, startingBalance },
      })
      setEditingId(null)
    } else {
      dispatch({ type: 'addAccount', account: { name, type: form.type, startingBalance } })
    }
    setForm(emptyForm)
  }

  function startEdit(a: Account) {
    setEditingId(a.id)
    setForm({ name: a.name, type: a.type, startingBalance: String(a.startingBalance) })
  }

  function remove(a: Account) {
    const count = state.expenses.filter((e) => e.accountId === a.id).length
    const msg =
      count > 0
        ? `Delete "${a.name}" and its ${count} expense${count === 1 ? '' : 's'}?`
        : `Delete "${a.name}"?`
    if (window.confirm(msg)) dispatch({ type: 'deleteAccount', id: a.id })
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Accounts</h1>
      </div>

      <form className="card form-card" onSubmit={handleSubmit}>
        <h2>{editingId ? 'Edit account' : 'Add an account'}</h2>
        <div className="form-grid">
          <label>
            Name
            <input
              type="text"
              placeholder="e.g. Chase Checking"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </label>
          <label>
            Type
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as AccountType })}
            >
              {Object.entries(TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            {form.type === 'credit' ? 'Starting balance owed' : 'Starting balance'}
            <input
              type="number"
              step="0.01"
              placeholder="0.00"
              value={form.startingBalance}
              onChange={(e) => setForm({ ...form, startingBalance: e.target.value })}
            />
          </label>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn primary">
            {editingId ? 'Save changes' : 'Add account'}
          </button>
          {editingId && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                setEditingId(null)
                setForm(emptyForm)
              }}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="account-grid">
        {state.accounts.map((a) => {
          const balance = accountBalance(state, a.id)
          const spent = state.expenses
            .filter((e) => e.accountId === a.id)
            .reduce((s, e) => s + e.amount, 0)
          return (
            <div className="card account-card" key={a.id}>
              <div className="account-card-top">
                <div>
                  <div className="account-name">{a.name}</div>
                  <div className="muted small-text">{TYPE_LABELS[a.type]}</div>
                </div>
                <div className="row-actions">
                  <button className="btn small" onClick={() => startEdit(a)}>
                    Edit
                  </button>
                  <button className="btn small danger" onClick={() => remove(a)}>
                    Delete
                  </button>
                </div>
              </div>
              <div className={`account-balance ${a.type === 'credit' && balance > 0 ? 'neg' : ''}`}>
                {fmtMoney(balance)}
              </div>
              <div className="muted small-text">
                {a.type === 'credit' ? 'Balance owed' : 'Current balance'} · {fmtMoney(spent)} spent
                all-time
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
