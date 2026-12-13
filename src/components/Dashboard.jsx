import { useMemo, useState, memo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { createPortal } from 'react-dom'
import { useTransactions } from '../context/TransactionContext'
import { useCategories } from '../context/CategoriesContext'
import { useBudgets } from '../context/BudgetContext'
import { usePrivacy } from '../context/PrivacyContext'
import { formatCurrency, maskCurrency, formatNumber, maskNumber } from '../utils/format'
import InsightsPanel from './InsightsPanel'
import MonthlyProjection from './MonthlyProjection'
import SavingsGoals from './SavingsGoals'
import SubscriptionsWidget from './SubscriptionsWidget'
import TransactionItem from './TransactionItem'
import TransactionForm from './TransactionForm' // 👈 Import del form
import BudgetManagerModal from './BudgetManagerModal'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell
} from 'recharts'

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

const CustomBarTooltip = memo(({ active, payload }) => {
  const { isPrivacyEnabled } = usePrivacy()
  const fmt = isPrivacyEnabled ? maskCurrency : formatCurrency
  if (active && payload && payload.length) {
    const data = payload[0].payload
    return (
      <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl p-3 shadow-xl text-sm">
        <p className="text-[var(--text-primary)] font-medium flex items-center gap-2">
          <span className="text-lg">{data.emoji}</span> {data.name}
        </p>
        <p className="text-[var(--text-secondary)] mt-1">{fmt(data.value)}</p>
      </div>
    )
  }
  return null
})

function Dashboard() {
  const { filteredTransactions, transactions, monthFilter, updateTransaction } = useTransactions() // 👈 Aggiunto updateTransaction
  const { categories } = useCategories()
  const { getBudget } = useBudgets()
  const { isPrivacyEnabled, togglePrivacy } = usePrivacy()
  const [activeTab, setActiveTab] = useState('expense')
  const [showBudgetModal, setShowBudgetModal] = useState(false)
  const [showBudgetInfo, setShowBudgetInfo] = useState(false)

  // 👇 STATI PER LA MODIFICA VELOCE DALLA DASHBOARD
  const [editingTransaction, setEditingTransaction] = useState(null)
  const [showEditModal, setShowEditModal] = useState(false)

  const fmt = useMemo(() => isPrivacyEnabled ? maskCurrency : formatCurrency, [isPrivacyEnabled])
  const fmtNumber = useMemo(() => isPrivacyEnabled ? maskNumber : formatNumber, [isPrivacyEnabled])

  const stats = useMemo(() => {
    const income = filteredTransactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
    const expense = filteredTransactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
    const balance = income - expense

    let prevMonthIncome = 0, prevMonthExpense = 0
    if (monthFilter !== 'all') {
      const [year, month] = monthFilter.split('-').map(Number)
      const prevDate = new Date(year, month - 2, 1)
      const prevMonthStr = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`
      prevMonthIncome = transactions.filter(t => t.type === 'income' && t.date.startsWith(prevMonthStr)).reduce((s, t) => s + t.amount, 0)
      prevMonthExpense = transactions.filter(t => t.type === 'expense' && t.date.startsWith(prevMonthStr)).reduce((s, t) => s + t.amount, 0)
    }
    const incomeTrend = prevMonthIncome ? ((income - prevMonthIncome) / prevMonthIncome * 100) : null
    const expenseTrend = prevMonthExpense ? ((expense - prevMonthExpense) / prevMonthExpense * 100) : null

    const expenseByCategory = categories.expense
      .map(cat => {
        const value = filteredTransactions.filter(t => t.type === 'expense' && t.category === cat.name).reduce((s, t) => s + t.amount, 0)
        return {
          name: cat.name,
          value,
          color: cat.color,
          emoji: cat.emoji,
          budget: monthFilter !== 'all' ? getBudget(monthFilter, cat.name) : 0
        }
      })
      .filter(c => c.value > 0)
      .sort((a, b) => b.value - a.value)

    const incomeByCategory = categories.income
      .map(cat => ({
        name: cat.name,
        value: filteredTransactions.filter(t => t.type === 'income' && t.category === cat.name).reduce((s, t) => s + t.amount, 0),
        color: cat.color,
        emoji: cat.emoji
      }))
      .filter(c => c.value > 0)
      .sort((a, b) => b.value - a.value)

    const recentTransactions = [...filteredTransactions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5)

    const allTransactions = [...transactions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 10)

    const hasBudgets = monthFilter !== 'all' && expenseByCategory.some(cat => cat.budget > 0)

    return { 
      income, expense, balance, incomeTrend, expenseTrend, 
      expenseByCategory, incomeByCategory, 
      recentTransactions, allTransactions,
      hasBudgets
    }
  }, [filteredTransactions, transactions, monthFilter, categories, getBudget])

  const currentData = useMemo(() => {
    return activeTab === 'expense' ? stats.expenseByCategory : stats.incomeByCategory
  }, [activeTab, stats.expenseByCategory, stats.incomeByCategory])

  const openBudgetInfo = () => setShowBudgetInfo(true)
  const closeBudgetInfo = () => setShowBudgetInfo(false)

  // 👇 FUNZIONI PER LA MODIFICA VELOCE DALLA DASHBOARD
  const handleEditTransaction = (transaction) => {
    setEditingTransaction(transaction)
    setShowEditModal(true)
  }

  const handleSaveEdit = async (updatedData) => {
    await updateTransaction(editingTransaction.id, updatedData)
    setShowEditModal(false)
    setEditingTransaction(null)
  }

  return (
    <section className="space-y-5">
      {/* 1. SALDO */}
      <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-lg">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-medium text-[var(--text-secondary)]">
            Saldo {monthFilter !== 'all' ? 'del mese' : 'totale'}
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

      {/* 2. INSIGHTS */}
      <InsightsPanel isYearly={monthFilter === 'all'} />

      {/* 3. PREVISIONE FINE MESE */}
      {monthFilter !== 'all' && <MonthlyProjection />}

      {/* 4. ULTIME TRANSAZIONI */}
      {monthFilter === 'all' ? (
        <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Ultime transazioni dell'anno</h2>
            <Link to="/transactions" className="text-xs font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors">
              Vedi tutte →
            </Link>
          </div>
          {stats.allTransactions.length === 0 ? (
            <p className="text-[var(--text-secondary)] text-center py-4 text-sm">Nessuna transazione</p>
          ) : (
            <div className="space-y-2">
              {stats.allTransactions.map(t => (
                <TransactionItem 
                  key={t.id} 
                  transaction={t} 
                  categories={categories} 
                  fmtNumber={fmtNumber}
                  onUpdate={handleEditTransaction} // 👈 Aggiunto onUpdate
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Ultime transazioni</h2>
            <Link to="/transactions" className="text-xs font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors">
              Vedi tutte →
            </Link>
          </div>
          {stats.recentTransactions.length === 0 ? (
            <p className="text-[var(--text-secondary)] text-center py-4 text-sm">Nessuna transazione recente</p>
          ) : (
            <div className="space-y-2">
              {stats.recentTransactions.map(t => (
                <TransactionItem 
                  key={t.id} 
                  transaction={t} 
                  categories={categories} 
                  fmtNumber={fmtNumber}
                  onUpdate={handleEditTransaction} // 👈 Aggiunto onUpdate
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. OBIETTIVI DI RISPARMIO */}
      <SavingsGoals />

      {/* 5b. ABBONAMENTI */}
      <SubscriptionsWidget />

      {/* 6. GRAFICO SPESE / ENTRATE */}
      <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-lg">
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setActiveTab('expense')}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
              activeTab === 'expense' ? 'bg-[var(--danger)]/20 text-[var(--danger)]' : 'bg-white/5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Spese
          </button>
          <button
            onClick={() => setActiveTab('income')}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
              activeTab === 'income' ? 'bg-[var(--success)]/20 text-[var(--success)]' : 'bg-white/5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Entrate
          </button>
        </div>

        {currentData.length === 0 ? (
          <p className="text-[var(--text-secondary)] text-center py-8 text-sm">
            Nessuna {activeTab === 'expense' ? 'spesa' : 'entrata'}
          </p>
        ) : (
          <div style={{ minHeight: '240px', width: '100%' }}>
            <ResponsiveContainer width="100%" height={Math.max(currentData.length * 44, 200)}>
              <BarChart layout="vertical" data={currentData} margin={{ left: 0, right: 20 }}>
                <defs>
                  {currentData.map((entry, idx) => (
                    <linearGradient key={idx} id={`barGrad-${activeTab}-${idx}`} x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor={entry.color} stopOpacity={0.9} />
                      <stop offset="100%" stopColor={entry.color} stopOpacity={0.4} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                <XAxis type="number" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                <YAxis dataKey="name" type="category" tick={{ fill: 'var(--text-primary)', fontSize: 13 }} width={100} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomBarTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
                <Bar dataKey="value" radius={[0,8,8,0]} isAnimationActive={false} barSize={24}>
                  {currentData.map((entry, idx) => (
                    <Cell key={idx} fill={`url(#barGrad-${activeTab}-${idx})`} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 7. BUDGET MENSILE (card separata) */}
      {monthFilter !== 'all' && (
        <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-[var(--accent)]">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Budget mensile
              <button
                onClick={openBudgetInfo}
                className="w-5 h-5 rounded-full bg-[var(--accent)]/20 text-[var(--accent)] text-xs font-bold flex items-center justify-center hover:bg-[var(--accent)]/30 transition-colors shrink-0"
                aria-label="Info sul budget"
                title="Come funziona il budget mensile"
              >
                i
              </button>
            </h3>
            <button
              onClick={() => setShowBudgetModal(true)}
              className="text-xs bg-[var(--accent)]/20 text-[var(--accent)] hover:bg-[var(--accent)]/30 px-3 py-1.5 rounded-full transition-colors"
            >
              + Nuovo
            </button>
          </div>

          {stats.hasBudgets ? (
            <div className="space-y-2">
              {stats.expenseByCategory.map(cat => {
                const budget = cat.budget
                if (budget === 0) return null
                const spent = cat.value
                const percent = Math.min((spent / budget) * 100, 100)
                const isOver = spent > budget
                return (
                  <div key={cat.name} className="flex items-center gap-2 text-xs">
                    <span className="w-20 truncate text-[var(--text-secondary)]">{cat.emoji} {cat.name}</span>
                    <div className="flex-1 h-1.5 bg-[var(--border)] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${percent}%`,
                          backgroundColor: isOver ? 'var(--danger)' : cat.color
                        }}
                      />
                    </div>
                    <span className="w-20 text-right text-[var(--text-secondary)]">
                      {fmt(spent)} / {fmt(budget)}
                    </span>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="bg-white/5 rounded-xl p-4 text-center border border-dashed border-[var(--border)]">
              <p className="text-sm text-[var(--text-secondary)]">
                Non hai ancora impostato limiti di budget per questo mese.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Modali */}
      {showBudgetModal && (
        <BudgetManagerModal
          onClose={() => setShowBudgetModal(false)}
          month={monthFilter}
        />
      )}

      {showBudgetInfo && createPortal(
        <BudgetInfoModal onClose={closeBudgetInfo} />,
        document.body
      )}

      {/* 👇 Aggiunto il modale di modifica dalla Dashboard */}
      {showEditModal && (
        <TransactionForm
          transaction={editingTransaction}
          onSave={handleSaveEdit}
          onClose={() => {
            setShowEditModal(false)
            setEditingTransaction(null)
          }}
        />
      )}
    </section>
  )
}

// ============================================================
// MODALE INFO BUDGET
// ============================================================
function BudgetInfoModal({ onClose }) {
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4" onClick={onClose}>
      <div 
        className="w-full max-w-lg bg-[var(--bg-secondary)] border border-[var(--border)] rounded-3xl p-4 sm:p-6 pt-safe pb-safe shadow-2xl max-h-[85vh] overflow-y-auto animate-zoom-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
            <span>💰</span> Come funziona il budget mensile
          </h3>
          <button
            onClick={onClose}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-2xl leading-none"
          >
            &times;
          </button>
        </div>

        <div className="space-y-4 text-sm text-[var(--text-secondary)]">
          <p>
            Il <span className="text-[var(--text-primary)] font-medium">Budget mensile</span> ti aiuta a controllare le spese per categoria, evitando di superare i limiti che ti sei prefissato.
          </p>

          <div className="bg-white/5 rounded-xl p-4 space-y-2">
            <p className="text-[var(--text-primary)] font-medium">📊 Come funziona</p>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>Per ogni categoria di spesa puoi impostare un <strong>limite mensile</strong>.</li>
              <li>La <span className="text-[var(--accent)]">barra colorata</span> mostra quanto hai speso rispetto al limite: 
                <span className="text-[var(--success)]"> verde</span> se sei sotto, 
                <span className="text-[var(--danger)]"> rosso</span> se hai superato.</li>
              <li>Puoi <strong>modificare il budget</strong> in qualsiasi momento dalla sezione "Gestione Budget" nel profilo.</li>
            </ul>
          </div>

          <div className="bg-white/5 rounded-xl p-4 space-y-2">
            <p className="text-[var(--text-primary)] font-medium">🔄 Perché è utile</p>
            <ul className="space-y-1.5 text-xs sm:text-sm list-disc list-inside">
              <li>Ti aiuta a <strong>non sforare</strong> le spese previste.</li>
              <li>Dà una <strong>visione chiara</strong> di dove stai spendendo di più.</li>
              <li>Permette di <strong>correggere il tiro</strong> durante il mese.</li>
            </ul>
          </div>

          <div className="bg-white/5 rounded-xl p-3 text-center text-xs text-[var(--text-secondary)] italic">
            I budget vengono salvati per ogni mese e puoi impostarli con pochi click.
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full mt-4 px-4 py-2 rounded-full text-sm font-medium bg-[var(--accent)] text-[var(--bg-primary)] hover:bg-[var(--accent-hover)] transition-colors"
        >
          Ho capito
        </button>
      </div>
    </div>
  )
}

export default memo(Dashboard)