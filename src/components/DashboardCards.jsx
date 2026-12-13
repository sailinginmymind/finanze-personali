import { memo, useMemo, useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { createPortal } from 'react-dom'
import { useTransactions } from '../context/TransactionContext'
import { useCategories } from '../context/CategoriesContext'
import { useBudgets } from '../context/BudgetContext'
import { usePrivacy } from '../context/PrivacyContext'
import { formatCurrency, maskCurrency, formatNumber, maskNumber } from '../utils/format'
import InsightsPanel from './InsightsPanel'
import MonthlyProjection from './MonthlyProjection'
import TransactionItem from './TransactionItem'
import TransactionForm from './TransactionForm'
import BudgetManagerModal from './BudgetManagerModal'
import { InfoIcon } from './InfoSystem'

// ============================================================
// 1. CARD SALDO
// ============================================================
export function BalanceCard({ onInfo }) {
  const { transactions, filteredTransactions, monthFilter } = useTransactions()
  const { isPrivacyEnabled, togglePrivacy } = usePrivacy()
  const fmt = isPrivacyEnabled ? maskCurrency : formatCurrency

  const stats = useMemo(() => {
    const income = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
    const expense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
    const balance = income - expense

    let monthChange = null
    if (monthFilter !== 'all') {
      const [year, month] = monthFilter.split('-').map(Number)

      const currentIncome = filteredTransactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
      const currentExpense = filteredTransactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
      const currentNet = currentIncome - currentExpense

      const prevDate = new Date(year, month - 2, 1)
      const prevKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`
      const prevMonthLabel = prevDate.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })

      const prevIncome = transactions.filter(t => t.type === 'income' && t.date.startsWith(prevKey)).reduce((s, t) => s + t.amount, 0)
      const prevExpense = transactions.filter(t => t.type === 'expense' && t.date.startsWith(prevKey)).reduce((s, t) => s + t.amount, 0)
      const prevNet = prevIncome - prevExpense

      const diff = currentNet - prevNet
      const isPositive = diff >= 0

      let displayText = ''
      if (prevNet === 0) {
        displayText = `${isPositive ? '+ ' : ''}${fmt(Math.abs(diff))} rispetto a ${prevMonthLabel}`
      } else {
        const percent = (diff / Math.abs(prevNet)) * 100
        if (Math.abs(percent) > 1000) {
          displayText = `${isPositive ? '+ ' : '- '}${fmt(Math.abs(diff))} rispetto a ${prevMonthLabel}`
        } else {
          displayText = `${isPositive ? '+' : ''}${percent.toFixed(1)}% (${isPositive ? '+' : '-'}${fmt(Math.abs(diff))}) rispetto a ${prevMonthLabel}`
        }
      }

      monthChange = { isPositive, displayText }
    }

    return { income, expense, balance, monthChange }
  }, [transactions, filteredTransactions, monthFilter, fmt])

  const EyeIcon = ({ closed }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5" aria-hidden="true">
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

  const isPositiveBalance = stats.balance >= 0

  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-lg">
      <div className="flex items-center justify-between mb-1 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <p className="text-xs font-medium text-[var(--text-secondary)]">Saldo attuale</p>
          <InfoIcon
            size="sm"
            onClick={() => onInfo?.({
              title: 'Saldo attuale',
              headerIcon: '💰',
              intro: 'Il saldo **cumulativo** di tutte le transazioni: entrate meno uscite, dall\'inizio della tua storia con Fin.Io.',
              sections: [
                { icon: '👀', title: 'Cosa stai guardando', body: 'Il numero grande è il **saldo totale** (somma di tutte le entrate meno tutte le spese). Sotto, **entrate** e **spese** totali complessive. Il badge colorato mostra la **variazione del netto mensile** rispetto al mese scorso.' },
                { icon: '🎯', title: 'Come si calcola', body: '`Saldo = Σ Entrate − Σ Uscite` su tutte le transazioni registrate, indipendentemente dal mese selezionato. Non è il saldo del conto bancario: è il saldo "Fin.Io".' },
                { icon: '💡', title: 'Cosa significa il colore', body: '**Verde** = saldo positivo (stai accumulando). **Rosso** = saldo negativo (stai spendendo più di quanto hai guadagnato da quando usi l\'app).' },
                { icon: '📊', title: 'Il trend mensile', body: 'La variazione (es. **+12.3% (+€240)**) confronta il **netto del mese selezionato** (entrate − uscite di quel mese) con il **netto del mese precedente**. Non è la variazione del saldo totale, ma del suo "flusso" mensile: più veritiero.' },
                { icon: '👆', title: 'Come usarlo', body: 'Il pulsante 👁 in alto a destra attiva la **privacy mode** (nasconde gli importi). Utile in pubblico o in condivisione schermo.' }
              ]
            })}
            label="Informazioni sul saldo"
          />
        </div>
        <button
          onClick={togglePrivacy}
          className="p-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-white/10 transition-colors shrink-0"
          aria-label={isPrivacyEnabled ? 'Mostra importi' : 'Nascondi importi'}
        >
          <EyeIcon closed={isPrivacyEnabled} />
        </button>
      </div>

      <p className={`text-4xl sm:text-5xl font-black tracking-tight tabular-nums ${isPositiveBalance ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
        {fmt(stats.balance)}
      </p>

      {stats.monthChange && (
        <div className={`flex items-center gap-1 text-xs font-medium mt-0.5 ${stats.monthChange.isPositive ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
          <span>{stats.monthChange.isPositive ? '▲' : '▼'}</span>
          <span>{stats.monthChange.displayText}</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 mt-4 border-t border-[var(--border)]/30 pt-3">
        <div className="flex items-center gap-2">
          <span className="text-lg" aria-hidden="true">💰</span>
          <div>
            <p className="text-[10px] text-[var(--text-secondary)]">Entrate totali</p>
            <p className="text-sm font-semibold text-[var(--success)] tabular-nums">{fmt(stats.income)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-lg" aria-hidden="true">💸</span>
          <div>
            <p className="text-[10px] text-[var(--text-secondary)]">Spese totali</p>
            <p className="text-sm font-semibold text-[var(--danger)] tabular-nums">{fmt(stats.expense)}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

// ============================================================
// 2. CARD INSIGHTS (wrapper — la "i" va aggiunta in InsightsPanel)
// ============================================================
export function InsightsCard({ onInfo }) {
  const { monthFilter } = useTransactions()
  // TODO: aggiungere `<InfoIcon onClick={() => onInfo({...})} />` nell'header di InsightsPanel
  return <InsightsPanel isYearly={monthFilter === 'all'} onInfo={onInfo} />
}

// ============================================================
// 3. CARD PREVISIONE (wrapper — la "i" va aggiunta in MonthlyProjection)
// ============================================================
export function ProjectionCard({ onInfo }) {
  const { monthFilter } = useTransactions()
  if (monthFilter === 'all') return null
  // TODO: aggiungere `<InfoIcon onClick={() => onInfo({...})} />` nell'header di MonthlyProjection
  return <MonthlyProjection onInfo={onInfo} />
}

// ============================================================
// 4. CARD ULTIME TRANSAZIONI
// ============================================================
export function RecentTransactionsCard({ onInfo }) {
  const { filteredTransactions, transactions, monthFilter, updateTransaction } = useTransactions()
  const { categories } = useCategories()
  const { isPrivacyEnabled } = usePrivacy()
  const fmtNumber = isPrivacyEnabled ? maskNumber : formatNumber

  const [editingTransaction, setEditingTransaction] = useState(null)
  const [showEditModal, setShowEditModal] = useState(false)

  const handleEditTransaction = (transaction) => {
    setEditingTransaction(transaction)
    setShowEditModal(true)
  }

  const handleSaveEdit = async (updatedData) => {
    await updateTransaction(editingTransaction.id, updatedData)
    setShowEditModal(false)
    setEditingTransaction(null)
  }

  const stats = useMemo(() => {
    const recentTransactions = [...filteredTransactions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5)

    const allTransactions = [...transactions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 10)

    return { recentTransactions, allTransactions }
  }, [filteredTransactions, transactions])

  const infoContent = {
    title: 'Ultime transazioni',
    headerIcon: '💸',
    intro: 'Le transazioni più recenti del periodo, con accesso rapido alla modifica.',
    sections: [
      { icon: '👀', title: 'Cosa stai guardando', body: 'Se hai selezionato un mese: le **5 transazioni più recenti** di quel mese. Se sei in "Tutto l\'anno": le **10 più recenti** dell\'intero storico. Ogni riga mostra categoria, nota (se presente), data e importo.' },
      { icon: '👆', title: 'Come interagire', body: '**Clicca su una riga** per aprire il pannello dei dettagli. Il menu **⋮** a destra apre le azioni rapide: **Modifica** (apre il form precompilato) ed **Elimina** (conferma con modale).' },
      { icon: '🎯', title: 'A cosa serve', body: 'Controllo rapido: vedi le ultime spese e puoi correggerle al volo (es. importo sbagliato, categoria errata). È il tuo "cruscotto" quotidiano della Dashboard.' },
      { icon: '💡', title: 'Suggerimento', body: 'Se modifichi spesso la stessa categoria o nota, probabilmente stai sbagliando ad inserirla: correggi il **template** del form o crea una categoria dedicata.' }
    ]
  }

  if (monthFilter === 'all') {
    return (
      <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-lg">
        <div className="flex items-center justify-between mb-3 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-sm font-semibold text-[var(--text-primary)] truncate">Ultime transazioni dell'anno</h2>
            <InfoIcon size="sm" onClick={() => onInfo?.(infoContent)} label="Informazioni sulle ultime transazioni" />
          </div>
          <Link to="/transactions" className="text-xs font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors shrink-0">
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
                onUpdate={handleEditTransaction}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-lg">
      <div className="flex items-center justify-between mb-3 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] truncate">Ultime transazioni</h2>
          <InfoIcon size="sm" onClick={() => onInfo?.(infoContent)} label="Informazioni sulle ultime transazioni" />
        </div>
        <Link to="/transactions" className="text-xs font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors shrink-0">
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
              onUpdate={handleEditTransaction}
            />
          ))}
        </div>
      )}

      {showEditModal && createPortal(
        <TransactionForm
          transaction={editingTransaction}
          onSave={handleSaveEdit}
          onClose={() => {
            setShowEditModal(false)
            setEditingTransaction(null)
          }}
        />,
        document.body
      )}
    </div>
  )
}

// ============================================================
// 5. CARD BUDGET MENSILE
// ============================================================
export function BudgetCard({ onInfo }) {
  const { filteredTransactions, monthFilter } = useTransactions()
  const { categories } = useCategories()
  const { getBudget } = useBudgets()
  const { isPrivacyEnabled } = usePrivacy()
  const fmt = isPrivacyEnabled ? maskCurrency : formatCurrency
  const [showBudgetModal, setShowBudgetModal] = useState(false)

  useEffect(() => {
    if (showBudgetModal) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [showBudgetModal])

  const stats = useMemo(() => {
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

    const hasBudgets = monthFilter !== 'all' && expenseByCategory.some(cat => cat.budget > 0)
    return { expenseByCategory, hasBudgets }
  }, [filteredTransactions, monthFilter, categories, getBudget])

  if (monthFilter === 'all') return null

  return (
    <>
      <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-lg space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-[var(--accent)] shrink-0" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 className="text-sm font-semibold text-[var(--text-primary)] truncate">Budget mensile</h3>
            <InfoIcon
              size="sm"
              onClick={() => onInfo?.({
                title: 'Budget mensile',
                headerIcon: '🎯',
                intro: 'Il **termometro** delle tue spese: quanto hai consumato del budget che ti sei prefissato per ogni categoria.',
                sections: [
                  { icon: '👀', title: 'Cosa stai guardando', body: 'Per ogni categoria con budget: la **barra colorata** riempita in base a quanto hai speso rispetto al limite. Il colore cambia con la percentuale consumata.' },
                  { icon: '🎯', title: 'Come funziona', body: 'Imposta un **limite mensile** per categoria (dal pulsante "+ Nuovo"). La barra mostra `speso / budget`. Puoi modificare o rimuovere i limiti in qualsiasi momento.' },
                  { icon: '💡', title: 'Cosa significano i colori', body: '**Verde** = sotto budget. **Giallo** = tra 80% e 100% (attenzione). **Rosso** = budget superato (hai sforato). Il colore della barra è quello della categoria finché resti sotto il 100%, poi diventa rosso.' },
                  { icon: '✍️', title: 'Come usarlo', body: 'A inizio mese imposta i budget per le categorie in cui vuoi tenere sotto controllo la spesa (es. Cibo, Svago, Shopping). Poi torna qui a metà mese per vedere se sei in linea.' }
                ]
              })}
              label="Informazioni sul budget mensile"
            />
          </div>
          <button
            onClick={() => setShowBudgetModal(true)}
            className="text-xs bg-[var(--accent)]/20 text-[var(--accent)] hover:bg-[var(--accent)]/30 px-3 py-1.5 rounded-full transition-colors shrink-0"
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
                  <span className="w-20 text-right text-[var(--text-secondary)] tabular-nums">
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

      {showBudgetModal && createPortal(
        <BudgetManagerModal
          onClose={() => setShowBudgetModal(false)}
          month={monthFilter}
        />,
        document.body
      )}
    </>
  )
}