import { useMemo } from 'react'
import {
  CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts'
import { useTransactions } from '../context/TransactionContext'
import { useCategories } from '../context/CategoriesContext'
import { useBudgets } from '../context/BudgetContext'
import { usePrivacy } from '../context/PrivacyContext'
import { formatCurrency, maskCurrency } from '../utils/format'

const monthKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
const monthLabel = (date) => date.toLocaleDateString('it-IT', { month: 'short' }).replace('.', '')

function ChartTooltip({ active, payload, label, formatter }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-3 py-2 shadow-xl text-xs">
      {label && <p className="mb-1 font-semibold text-[var(--text-primary)]">{label}</p>}
      {payload.map((item) => (
        <p key={item.dataKey} style={{ color: item.color || item.payload?.color }} className="py-0.5">
          {item.name || item.payload?.name}: <span className="font-semibold">{formatter(item.value)}</span>
        </p>
      ))}
    </div>
  )
}

export default function AnalyticsPanel() {
  const { transactions, filteredTransactions, monthFilter } = useTransactions()
  const { categories } = useCategories()
  const { budgets } = useBudgets()
  const { isPrivacyEnabled } = usePrivacy()
  const fmt = isPrivacyEnabled ? maskCurrency : formatCurrency

  const analytics = useMemo(() => {
    const selectedDate = monthFilter === 'all'
      ? new Date()
      : new Date(Number(monthFilter.slice(0, 4)), Number(monthFilter.slice(5, 7)) - 1, 1)

    const trend = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(selectedDate.getFullYear(), selectedDate.getMonth() - (5 - index), 1)
      const key = monthKey(date)
      const monthTransactions = transactions.filter((item) => item.date?.startsWith(key))
      return {
        month: monthLabel(date),
        income: monthTransactions.filter((item) => item.type === 'income').reduce((sum, item) => sum + Number(item.amount || 0), 0),
        expense: monthTransactions.filter((item) => item.type === 'expense').reduce((sum, item) => sum + Number(item.amount || 0), 0)
      }
    })

    const expenseTotal = filteredTransactions
      .filter((item) => item.type === 'expense')
      .reduce((sum, item) => sum + Number(item.amount || 0), 0)
    const expenseCategories = categories.expense.map((category) => {
      const value = filteredTransactions
        .filter((item) => item.type === 'expense' && item.category === category.name)
        .reduce((sum, item) => sum + Number(item.amount || 0), 0)
      return { ...category, value, share: expenseTotal > 0 ? (value / expenseTotal) * 100 : 0 }
    }).filter((category) => category.value > 0).sort((a, b) => b.value - a.value)

    const monthBudgets = monthFilter === 'all' ? {} : (budgets[monthFilter] || {})
    const budgetRows = Object.entries(monthBudgets)
      .map(([name, amount]) => {
        const category = categories.expense.find((item) => item.name === name)
        const spent = filteredTransactions
          .filter((item) => item.type === 'expense' && item.category === name)
          .reduce((sum, item) => sum + Number(item.amount || 0), 0)
        const budget = Number(amount) || 0
        return { name, emoji: category?.emoji || '📌', color: category?.color || 'var(--accent)', budget, spent, remaining: budget - spent, percent: budget > 0 ? (spent / budget) * 100 : 0 }
      })
      .filter((item) => item.budget > 0)
      .sort((a, b) => b.percent - a.percent)

    return { trend, expenseTotal, expenseCategories, budgetRows }
  }, [transactions, filteredTransactions, categories, monthFilter, budgets])

  const periodLabel = monthFilter === 'all'
    ? `ultimi 6 mesi · ${new Date().getFullYear()}`
    : `ultimi 6 mesi fino a ${new Date(Number(monthFilter.slice(0, 4)), Number(monthFilter.slice(5, 7)) - 1, 1).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })}`

  return (
    <section className="space-y-4" aria-label="Analisi finanziaria">
      <div className="flex items-end justify-between gap-3 px-1">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Analisi finanziaria</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">Una lettura più chiara dei tuoi movimenti</p>
        </div>
        <span className="text-[10px] sm:text-xs text-[var(--text-secondary)] text-right">{periodLabel}</span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <article className="min-w-0 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-lg">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">Entrate e uscite</h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">Confronto mensile</p>
            </div>
            <span className="text-[10px] text-[var(--text-secondary)]">6 mesi</span>
          </div>
          {analytics.trend.every((item) => item.income === 0 && item.expense === 0) ? (
            <p className="py-12 text-center text-sm text-[var(--text-secondary)]">Non ci sono ancora dati sufficienti per questo grafico.</p>
          ) : (
            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.trend} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(value) => isPrivacyEnabled ? '***' : value >= 1000 ? `${(value / 1000).toFixed(1)}k` : `${value}`} width={42} />
                  <Tooltip content={<ChartTooltip formatter={fmt} />} />
                  <Legend wrapperStyle={{ fontSize: 11, color: 'var(--text-secondary)' }} />
                  <Line type="monotone" dataKey="income" name="Entrate" stroke="var(--success)" strokeWidth={2.5} dot={{ r: 3, fill: 'var(--success)' }} activeDot={{ r: 5 }} />
                  <Line type="monotone" dataKey="expense" name="Uscite" stroke="var(--danger)" strokeWidth={2.5} dot={{ r: 3, fill: 'var(--danger)' }} activeDot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>

        <article className="min-w-0 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-lg">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Dove spendi</h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">Distribuzione per categoria nel periodo selezionato</p>
          </div>
          {analytics.expenseCategories.length === 0 ? (
            <p className="py-12 text-center text-sm text-[var(--text-secondary)]">Nessuna spesa da analizzare nel periodo selezionato.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-[minmax(130px,0.9fr)_minmax(0,1.1fr)] items-center gap-3">
              <div className="h-[190px] min-w-0 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={analytics.expenseCategories} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="82%" paddingAngle={2} stroke="none">
                      {analytics.expenseCategories.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                    </Pie>
                    <Tooltip content={<ChartTooltip formatter={fmt} />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[10px] text-[var(--text-secondary)]">Totale spese</span>
                  <strong className="text-sm text-[var(--text-primary)]">{fmt(analytics.expenseTotal)}</strong>
                </div>
              </div>
              <div className="space-y-2 min-w-0">
                {analytics.expenseCategories.slice(0, 6).map((category) => (
                  <div key={category.name} className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: category.color }} />
                    <span className="text-xs text-[var(--text-secondary)] truncate flex-1">{category.emoji} {category.name}</span>
                    <span className="text-xs font-medium text-[var(--text-primary)] tabular-nums">{isPrivacyEnabled ? '***' : `${category.share.toFixed(0)}%`}</span>
                  </div>
                ))}
                {analytics.expenseCategories.length > 6 && <p className="text-[10px] text-[var(--text-secondary)]">Altre {analytics.expenseCategories.length - 6} categorie incluse nel grafico</p>}
              </div>
            </div>
          )}
        </article>
      </div>

      {monthFilter !== 'all' && (
        <article className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-lg">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">Budget per categoria</h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">Spesa effettiva rispetto al limite impostato</p>
            </div>
            <span className="text-[10px] text-[var(--text-secondary)]">{analytics.budgetRows.length} budget</span>
          </div>
          {analytics.budgetRows.length === 0 ? (
            <p className="py-5 text-center text-sm text-[var(--text-secondary)]">Non hai ancora impostato budget per questo mese.</p>
          ) : (
            <div className="space-y-4">
              {analytics.budgetRows.map((item) => {
                const over = item.spent > item.budget
                const width = Math.min(item.percent, 100)
                return (
                  <div key={item.name} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="font-medium text-[var(--text-primary)] truncate">{item.emoji} {item.name}</span>
                      <span className={`shrink-0 tabular-nums ${over ? 'text-[var(--danger)]' : 'text-[var(--text-secondary)]'}`}>
                        {fmt(item.spent)} / {fmt(item.budget)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--border)] overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${width}%`, backgroundColor: over ? 'var(--danger)' : item.color }} />
                    </div>
                    <div className="flex justify-between gap-2 text-[10px] text-[var(--text-secondary)]">
                      <span>{isPrivacyEnabled ? '***' : `${item.percent.toFixed(0)}% utilizzato`}</span>
                      <span className={over ? 'text-[var(--danger)] font-medium' : ''}>{over ? `Superato di ${fmt(Math.abs(item.remaining))}` : `Disponibili ${fmt(item.remaining)}`}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </article>
      )}
    </section>
  )
}
