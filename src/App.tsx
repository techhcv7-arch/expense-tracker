import { useState } from 'react'
import { StoreProvider } from './store'
import Accounts from './views/Accounts'
import Bills from './views/Bills'
import Budgets from './views/Budgets'
import Categories from './views/Categories'
import Dashboard from './views/Dashboard'
import Expenses from './views/Expenses'
import Reports from './views/Reports'

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: '◧' },
  { id: 'expenses', label: 'Expenses', icon: '¤' },
  { id: 'accounts', label: 'Accounts', icon: '▤' },
  { id: 'budgets', label: 'Budgets', icon: '◔' },
  { id: 'bills', label: 'Bills', icon: '↻' },
  { id: 'reports', label: 'Reports', icon: '▥' },
  { id: 'categories', label: 'Categories', icon: '❖' },
] as const

type View = (typeof NAV)[number]['id']

export default function App() {
  const [view, setView] = useState<View>('dashboard')

  return (
    <StoreProvider>
      <div className="app">
        <aside className="sidebar">
          <div className="brand">
            <span className="brand-mark">$</span> Ledger
          </div>
          <nav>
            {NAV.map((item) => (
              <button
                key={item.id}
                className={`nav-item ${view === item.id ? 'active' : ''}`}
                onClick={() => setView(item.id)}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </nav>
        </aside>
        <main className="main">
          {view === 'dashboard' && <Dashboard onNavigate={(v) => setView(v as View)} />}
          {view === 'expenses' && <Expenses />}
          {view === 'accounts' && <Accounts />}
          {view === 'budgets' && <Budgets />}
          {view === 'bills' && <Bills />}
          {view === 'reports' && <Reports />}
          {view === 'categories' && <Categories />}
        </main>
      </div>
    </StoreProvider>
  )
}
