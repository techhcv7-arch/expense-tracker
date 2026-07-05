import { useState, type FormEvent } from 'react'
import { useStore } from '../store'
import { currentMonthKey, fmtMoney, monthLabel, spendByCategoryForMonth } from '../utils'

export default function Budgets() {
  const { state, dispatch } = useStore()
  const { budgets, categories, expenses } = state

  const month = currentMonthKey()
  const spend = spendByCategoryForMonth(expenses, month)

  const unbudgeted = categories.filter((c) => !budgets.some((b) => b.categoryId === c.id))
  const [newCategoryId, setNewCategoryId] = useState('')
  const [newLimit, setNewLimit] = useState('')

  function addBudget(ev: FormEvent) {
    ev.preventDefault()
    const limit = parseFloat(newLimit)
    const categoryId = newCategoryId || unbudgeted[0]?.id
    if (!categoryId || !limit || limit <= 0) return
    dispatch({ type: 'setBudget', budget: { categoryId, monthlyLimit: limit } })
    setNewCategoryId('')
    setNewLimit('')
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Budgets</h1>
        <span className="muted">{monthLabel(month)}</span>
      </div>

      {unbudgeted.length > 0 && (
        <form className="card form-card" onSubmit={addBudget}>
          <h2>Set a monthly budget</h2>
          <div className="form-grid">
            <label>
              Category
              <select value={newCategoryId} onChange={(e) => setNewCategoryId(e.target.value)}>
                {unbudgeted.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Monthly limit
              <input
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                value={newLimit}
                onChange={(e) => setNewLimit(e.target.value)}
                required
              />
            </label>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn primary">
              Set budget
            </button>
          </div>
        </form>
      )}

      {budgets.length === 0 ? (
        <div className="card">
          <p className="empty">No budgets yet. Set one above to start tracking.</p>
        </div>
      ) : (
        <div className="budget-list">
          {budgets.map((b) => {
            const cat = categories.find((c) => c.id === b.categoryId)
            if (!cat) return null
            const spent = spend.get(b.categoryId) ?? 0
            const pct = (spent / b.monthlyLimit) * 100
            const status = pct >= 100 ? 'over' : pct >= 80 ? 'warn' : 'ok'
            return (
              <div className="card budget-card" key={b.categoryId}>
                <div className="budget-top">
                  <span className="cat-chip">
                    <span className="dot" style={{ background: cat.color }} />
                    <span className="strong">{cat.name}</span>
                  </span>
                  <div className="row-actions">
                    <BudgetEditor
                      current={b.monthlyLimit}
                      onSave={(limit) =>
                        dispatch({
                          type: 'setBudget',
                          budget: { categoryId: b.categoryId, monthlyLimit: limit },
                        })
                      }
                    />
                    <button
                      className="btn small danger"
                      onClick={() => dispatch({ type: 'removeBudget', categoryId: b.categoryId })}
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill ${status}`}
                    style={{ width: `${Math.min(pct, 100)}%` }}
                  />
                </div>
                <div className="budget-bottom">
                  <span>
                    {fmtMoney(spent)} of {fmtMoney(b.monthlyLimit)}
                    <span className="muted"> · {Math.round(pct)}%</span>
                  </span>
                  {status === 'over' && (
                    <span className="badge over">Over by {fmtMoney(spent - b.monthlyLimit)}</span>
                  )}
                  {status === 'warn' && <span className="badge warn">Approaching limit</span>}
                  {status === 'ok' && (
                    <span className="muted">{fmtMoney(b.monthlyLimit - spent)} left</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function BudgetEditor({ current, onSave }: { current: number; onSave: (limit: number) => void }) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(String(current))

  if (!editing) {
    return (
      <button
        className="btn small"
        onClick={() => {
          setValue(String(current))
          setEditing(true)
        }}
      >
        Edit
      </button>
    )
  }
  return (
    <span className="inline-edit">
      <input
        type="number"
        step="0.01"
        min="0.01"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoFocus
      />
      <button
        className="btn small primary"
        onClick={() => {
          const limit = parseFloat(value)
          if (limit > 0) onSave(limit)
          setEditing(false)
        }}
      >
        Save
      </button>
      <button className="btn small" onClick={() => setEditing(false)}>
        Cancel
      </button>
    </span>
  )
}
