# Ledger — Expense Tracker

A personal expense tracker for logging spending, tracking budgets, and staying on top of recurring bills across multiple accounts. All data lives in your browser's localStorage — no backend, no account needed.

## Features

- **Expenses** — log with amount, category, account, date, and note; edit/delete; filter history by month, category, or account
- **Accounts** — checking, savings, credit card, and cash accounts with live balances (credit cards track what you owe)
- **Budgets** — monthly limit per category with progress bars, near-limit warnings at 80%, and over-budget alerts
- **Recurring bills** — weekly/monthly/yearly bills with due-date tracking; "Mark paid" logs the expense and advances the due date; overdue and due-soon reminders surface on the dashboard
- **Reports** — spending by category, 6-month trend, account breakdown, period selector, and CSV export (expenses + summary)
- **Categories** — 10 sensible defaults plus custom categories with colors; deleting one moves its expenses to Other

## Running

```sh
npm install
npm run dev
```

Built with React 19, TypeScript, Vite, and Recharts. Currency is USD.
