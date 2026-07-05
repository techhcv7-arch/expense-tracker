import { useState, type FormEvent } from 'react'
import { useStore } from '../store'
import { fmtMoney } from '../utils'

const PALETTE = [
  '#4263eb', '#22a06b', '#e8590c', '#d6336c', '#7048e8',
  '#0ca678', '#e03131', '#f08c00', '#1971c2', '#868e96',
]

export default function Categories() {
  const { state, dispatch } = useStore()
  const { categories, expenses, budgets } = state

  const [name, setName] = useState('')
  const [color, setColor] = useState(PALETTE[0])
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')

  function addCategory(ev: FormEvent) {
    ev.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    if (categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) return
    dispatch({ type: 'addCategory', name: trimmed, color })
    setName('')
    setColor(PALETTE[(PALETTE.indexOf(color) + 1) % PALETTE.length])
  }

  function remove(id: string, catName: string) {
    const count = expenses.filter((e) => e.categoryId === id).length
    const msg =
      count > 0
        ? `Delete "${catName}"? Its ${count} expense${count === 1 ? '' : 's'} will move to Other.`
        : `Delete "${catName}"?`
    if (window.confirm(msg)) dispatch({ type: 'deleteCategory', id })
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Categories</h1>
      </div>

      <form className="card form-card" onSubmit={addCategory}>
        <h2>Add a category</h2>
        <div className="form-grid">
          <label>
            Name
            <input
              type="text"
              placeholder="e.g. Pets, Travel"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>
          <label>
            Color
            <div className="swatches">
              {PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`swatch ${c === color ? 'selected' : ''}`}
                  style={{ background: c }}
                  onClick={() => setColor(c)}
                  aria-label={`Color ${c}`}
                />
              ))}
            </div>
          </label>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn primary">
            Add category
          </button>
        </div>
      </form>

      <div className="card">
        <h2>All categories</h2>
        <table className="table">
          <thead>
            <tr>
              <th>Category</th>
              <th className="num">All-time spend</th>
              <th className="num">Budget</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => {
              const spent = expenses
                .filter((e) => e.categoryId === c.id)
                .reduce((s, e) => s + e.amount, 0)
              const budget = budgets.find((b) => b.categoryId === c.id)
              const isEditing = editingId === c.id
              return (
                <tr key={c.id}>
                  <td>
                    {isEditing ? (
                      <span className="inline-edit">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          autoFocus
                        />
                        <button
                          className="btn small primary"
                          onClick={() => {
                            if (editName.trim())
                              dispatch({ type: 'renameCategory', id: c.id, name: editName.trim() })
                            setEditingId(null)
                          }}
                        >
                          Save
                        </button>
                        <button className="btn small" onClick={() => setEditingId(null)}>
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <span className="cat-chip">
                        <span className="dot" style={{ background: c.color }} />
                        {c.name}
                        {c.isDefault && <span className="muted small-text"> · default</span>}
                      </span>
                    )}
                  </td>
                  <td className="num">{fmtMoney(spent)}</td>
                  <td className="num muted">
                    {budget ? `${fmtMoney(budget.monthlyLimit)}/mo` : '—'}
                  </td>
                  <td className="row-actions">
                    {!isEditing && (
                      <button
                        className="btn small"
                        onClick={() => {
                          setEditingId(c.id)
                          setEditName(c.name)
                        }}
                      >
                        Rename
                      </button>
                    )}
                    {c.id !== 'cat-other' && (
                      <button className="btn small danger" onClick={() => remove(c.id, c.name)}>
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
