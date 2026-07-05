/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useReducer, type ReactNode } from 'react'
import type { Account, AppState, Bill, Budget, Category, Expense } from './types'
import { uid } from './utils'

const STORAGE_KEY = 'expense-tracker-state-v1'

const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-groceries', name: 'Groceries', color: '#22a06b', isDefault: true },
  { id: 'cat-dining', name: 'Dining Out', color: '#e8590c', isDefault: true },
  { id: 'cat-transport', name: 'Transport', color: '#1971c2', isDefault: true },
  { id: 'cat-housing', name: 'Housing', color: '#7048e8', isDefault: true },
  { id: 'cat-utilities', name: 'Utilities', color: '#0ca678', isDefault: true },
  { id: 'cat-entertainment', name: 'Entertainment', color: '#d6336c', isDefault: true },
  { id: 'cat-health', name: 'Health', color: '#e03131', isDefault: true },
  { id: 'cat-shopping', name: 'Shopping', color: '#f08c00', isDefault: true },
  { id: 'cat-subscriptions', name: 'Subscriptions', color: '#3b5bdb', isDefault: true },
  { id: 'cat-other', name: 'Other', color: '#868e96', isDefault: true },
]

const DEFAULT_ACCOUNTS: Account[] = [
  { id: 'acc-checking', name: 'Checking', type: 'checking', startingBalance: 0 },
  { id: 'acc-credit', name: 'Credit Card', type: 'credit', startingBalance: 0 },
  { id: 'acc-cash', name: 'Cash', type: 'cash', startingBalance: 0 },
]

const initialState: AppState = {
  accounts: DEFAULT_ACCOUNTS,
  categories: DEFAULT_CATEGORIES,
  expenses: [],
  budgets: [],
  bills: [],
}

type Action =
  | { type: 'addExpense'; expense: Omit<Expense, 'id'> }
  | { type: 'updateExpense'; expense: Expense }
  | { type: 'deleteExpense'; id: string }
  | { type: 'addAccount'; account: Omit<Account, 'id'> }
  | { type: 'updateAccount'; account: Account }
  | { type: 'deleteAccount'; id: string }
  | { type: 'addCategory'; name: string; color: string }
  | { type: 'renameCategory'; id: string; name: string }
  | { type: 'deleteCategory'; id: string }
  | { type: 'setBudget'; budget: Budget }
  | { type: 'removeBudget'; categoryId: string }
  | { type: 'addBill'; bill: Omit<Bill, 'id'> }
  | { type: 'updateBill'; bill: Bill }
  | { type: 'deleteBill'; id: string }
  | { type: 'payBill'; billId: string; paidDate: string; nextDue: string }

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'addExpense':
      return { ...state, expenses: [...state.expenses, { ...action.expense, id: uid() }] }
    case 'updateExpense':
      return {
        ...state,
        expenses: state.expenses.map((e) => (e.id === action.expense.id ? action.expense : e)),
      }
    case 'deleteExpense':
      return { ...state, expenses: state.expenses.filter((e) => e.id !== action.id) }
    case 'addAccount':
      return { ...state, accounts: [...state.accounts, { ...action.account, id: uid() }] }
    case 'updateAccount':
      return {
        ...state,
        accounts: state.accounts.map((a) => (a.id === action.account.id ? action.account : a)),
      }
    case 'deleteAccount':
      return {
        ...state,
        accounts: state.accounts.filter((a) => a.id !== action.id),
        expenses: state.expenses.filter((e) => e.accountId !== action.id),
        bills: state.bills.filter((b) => b.accountId !== action.id),
      }
    case 'addCategory':
      return {
        ...state,
        categories: [
          ...state.categories,
          { id: uid(), name: action.name, color: action.color, isDefault: false },
        ],
      }
    case 'renameCategory':
      return {
        ...state,
        categories: state.categories.map((c) =>
          c.id === action.id ? { ...c, name: action.name } : c,
        ),
      }
    case 'deleteCategory': {
      // Reassign this category's expenses and bills to "Other" so nothing is orphaned.
      const fallback = 'cat-other'
      return {
        ...state,
        categories: state.categories.filter((c) => c.id !== action.id),
        budgets: state.budgets.filter((b) => b.categoryId !== action.id),
        expenses: state.expenses.map((e) =>
          e.categoryId === action.id ? { ...e, categoryId: fallback } : e,
        ),
        bills: state.bills.map((b) =>
          b.categoryId === action.id ? { ...b, categoryId: fallback } : b,
        ),
      }
    }
    case 'setBudget': {
      const exists = state.budgets.some((b) => b.categoryId === action.budget.categoryId)
      return {
        ...state,
        budgets: exists
          ? state.budgets.map((b) =>
              b.categoryId === action.budget.categoryId ? action.budget : b,
            )
          : [...state.budgets, action.budget],
      }
    }
    case 'removeBudget':
      return { ...state, budgets: state.budgets.filter((b) => b.categoryId !== action.categoryId) }
    case 'addBill':
      return { ...state, bills: [...state.bills, { ...action.bill, id: uid() }] }
    case 'updateBill':
      return { ...state, bills: state.bills.map((b) => (b.id === action.bill.id ? action.bill : b)) }
    case 'deleteBill':
      return { ...state, bills: state.bills.filter((b) => b.id !== action.id) }
    case 'payBill': {
      const bill = state.bills.find((b) => b.id === action.billId)
      if (!bill) return state
      return {
        ...state,
        expenses: [
          ...state.expenses,
          {
            id: uid(),
            amount: bill.amount,
            categoryId: bill.categoryId,
            accountId: bill.accountId,
            date: action.paidDate,
            note: `${bill.name} (recurring)`,
          },
        ],
        bills: state.bills.map((b) =>
          b.id === action.billId ? { ...b, nextDue: action.nextDue } : b,
        ),
      }
    }
  }
}

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return initialState
    const parsed = JSON.parse(raw) as AppState
    if (!parsed.accounts || !parsed.categories) return initialState
    return parsed
  } catch {
    return initialState
  }
}

const StoreContext = createContext<{ state: AppState; dispatch: React.Dispatch<Action> } | null>(
  null,
)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  return <StoreContext.Provider value={{ state, dispatch }}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used within StoreProvider')
  return ctx
}

/** Current balance: assets decrease with spending; credit cards accumulate what you owe. */
export function accountBalance(state: AppState, accountId: string): number {
  const account = state.accounts.find((a) => a.id === accountId)
  if (!account) return 0
  const spent = state.expenses
    .filter((e) => e.accountId === accountId)
    .reduce((sum, e) => sum + e.amount, 0)
  return account.type === 'credit'
    ? account.startingBalance + spent
    : account.startingBalance - spent
}
