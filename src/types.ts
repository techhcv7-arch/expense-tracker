export type AccountType = 'checking' | 'savings' | 'credit' | 'cash'

export interface Account {
  id: string
  name: string
  type: AccountType
  startingBalance: number
}

export interface Category {
  id: string
  name: string
  color: string
  isDefault: boolean
}

export interface Expense {
  id: string
  amount: number
  categoryId: string
  accountId: string
  date: string // YYYY-MM-DD
  note: string
}

export interface Budget {
  categoryId: string
  monthlyLimit: number
}

export type BillFrequency = 'weekly' | 'monthly' | 'yearly'

export interface Bill {
  id: string
  name: string
  amount: number
  categoryId: string
  accountId: string
  frequency: BillFrequency
  nextDue: string // YYYY-MM-DD
}

export interface AppState {
  accounts: Account[]
  categories: Category[]
  expenses: Expense[]
  budgets: Budget[]
  bills: Bill[]
}
