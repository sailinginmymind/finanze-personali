import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useTransactions } from '../context/TransactionContext'
import { useCategories } from '../context/CategoriesContext'
import { usePrivacy } from '../context/PrivacyContext'
import { formatCurrency, maskCurrency, formatNumber, maskNumber } from '../utils/format'
import InsightsPanel from './InsightsPanel'
import MonthlyProjection from './MonthlyProjection'
import SavingsGoals from './SavingsGoals'
import TransactionItem from './TransactionItem'
import AnalyticsPanel from './AnalyticsPanel'

// Icona occhio (aperto / chiuso) in stile outline
const EyeIcon = ({ closed }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
    {closed ? (
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12c1.292 4.338 5.31 7.5 10.066 7.5.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
    ) : (
      <>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </>
    )}
  </svg>
)

export default function Dashboard() {
  const { filteredTransactions, transactions, monthFilter } = useTransactions()
  const { categories } = useCategories()
  const { isPrivacyEnabled, togglePrivacy } = usePrivacy()

  const fmt = isPrivacyEnabled ? maskCurrency : formatCurrency
  const fmtNumber = isPrivacyEnabled ? maskNumber : formatNumber

  const stats = useMemo(() => {
    const income = filteredTransactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
    const expense = filteredTransactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
    const balance = income - expense

    // Ultime 5 transazioni per il mese selezionato (filteredTransactions)
    const recentTransactions = [...filteredTransactions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5)

    // Ultime 10 transazioni dell'anno corrente nella vista "Tutto l'anno"
    const allTransactions = [...filteredTransactions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 10)

    return { income, expense, balance, recentTransactions, allTransactions }
  }, [filteredTransactions])


  return (
    <section className="space-y-5">
      {/* Hero Card – con occhio privacy a destra */}
      <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-lg">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-medium text-[var(--text-secondary)]">
            Saldo {monthFilter !== 'all' ? 'del mese' : 'dell’anno'}
          </p>
          <button
            onClick={togglePrivacy}
            className="p-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-white/10 transition-colors"
            title={isPrivacyEnabled ? 'Mostra importi' : 'Nascondi importi'}
            aria-label={isPrivacyEnabled ? 'Mostra importi' : 'Nascondi importi'}
          >
            <EyeIcon closed={isPrivacyEnabled} />
          </button>
        </div>
        <p className={`text-3xl sm:text-4xl font-bold tracking-tight ${stats.balance >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
          {fmt(stats.balance)}
        </p>
        <div className="grid grid-cols-2 gap-3 mt-4">
          <div className="flex items-center gap-2">
            <span className="text-lg">💰</span>
            <div>
              <p className="text-[10px] text-[var(--text-secondary)]">Entrate</p>
              <p className="text-sm font-semibold text-[var(--success)]">{fmt(stats.income)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-lg">💸</span>
            <div>
              <p className="text-[10px] text-[var(--text-secondary)]">Spese</p>
              <p className="text-sm font-semibold text-[var(--danger)]">{fmt(stats.expense)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Insights: SEMPRE visibili (sia per mese che per anno) */}
      <InsightsPanel isYearly={monthFilter === 'all'} />

      {/* Previsione fine mese (solo mese corrente e se non è "Tutto l'anno") */}
      {monthFilter !== 'all' && <MonthlyProjection />}

      {/* Obiettivi di risparmio (sempre visibili) */}
      <SavingsGoals />

      <AnalyticsPanel />

      {/* Se "Tutto l'anno" mostra le ultime transazioni, altrimenti le ultime transazioni del mese */}
      {monthFilter === 'all' ? (
        <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Ultime transazioni dell'anno</h2>
            <Link
              to="/transactions"
              className="text-xs font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors"
            >
              Vedi tutte →
            </Link>
          </div>
          {stats.allTransactions.length === 0 ? (
            <p className="text-[var(--text-secondary)] text-center py-4 text-sm">Nessuna transazione</p>
          ) : (
            <div className="space-y-2">
              {stats.allTransactions.map(t => (
                <TransactionItem key={t.id} transaction={t} categories={categories} fmtNumber={fmtNumber} />
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Ultime transazioni</h2>
            <Link
              to="/transactions"
              className="text-xs font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors"
            >
              Vedi tutte →
            </Link>
          </div>
          {stats.recentTransactions.length === 0 ? (
            <p className="text-[var(--text-secondary)] text-center py-4 text-sm">Nessuna transazione recente</p>
          ) : (
            <div className="space-y-2">
              {stats.recentTransactions.map(t => (
                <TransactionItem key={t.id} transaction={t} categories={categories} fmtNumber={fmtNumber} />
              ))}
            </div>
          )}
        </div>
      )}

    </section>
  )
}
