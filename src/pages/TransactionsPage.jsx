import { useState, useMemo, useEffect } from 'react'
import { useTransactions } from '../context/TransactionContext'
import TransactionList from '../components/TransactionList'
import TransactionForm from '../components/TransactionForm' // 👈 Import aggiunto
import { formatCurrency } from '../utils/format'

// 👇 Hook personalizzato per il debounce
function useDebounce(value, delay = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => clearTimeout(timer)
  }, [value, delay])

  return debouncedValue
}

export default function TransactionsPage() {
  const { transactions, updateTransaction } = useTransactions() // 👈 Aggiunto updateTransaction
  const [filterType, setFilterType] = useState('all')
  const [search, setSearch] = useState('')
  const [loadedMonths, setLoadedMonths] = useState(1)
  
  // 👇 Nuovo stato per il filtro periodo
  const [periodMode, setPeriodMode] = useState('all') // 'all', 'months', 'custom'
  const [selectedMonths, setSelectedMonths] = useState(3)
  const [customMonth, setCustomMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })

  // 👇 STATI PER LA MODIFICA DELLE TRANSAZIONI
  const [editingTransaction, setEditingTransaction] = useState(null)
  const [showEditModal, setShowEditModal] = useState(false)

  const debouncedSearch = useDebounce(search, 300)

  // 👇 Genera lista di mesi disponibili
  const availableMonthsList = useMemo(() => {
    const monthsSet = new Set()
    transactions.forEach(t => {
      const month = t.date.substring(0, 7)
      monthsSet.add(month)
    })
    return Array.from(monthsSet).sort((a, b) => b.localeCompare(a))
  }, [transactions])

  // 👇 Filtra per periodo (logica più granulare)
  const transactionsByPeriod = useMemo(() => {
    if (periodMode === 'all') return transactions

    if (periodMode === 'months') {
      const now = new Date()
      const cutoffDate = new Date(now.getFullYear(), now.getMonth() - selectedMonths, 1)
      const cutoffStr = cutoffDate.toISOString().slice(0, 7)
      return transactions.filter(t => t.date >= cutoffStr)
    }

    if (periodMode === 'custom') {
      return transactions.filter(t => t.date.startsWith(customMonth))
    }

    return transactions
  }, [transactions, periodMode, selectedMonths, customMonth])

  const availableMonths = useMemo(() => {
    const monthsSet = new Set()
    transactionsByPeriod.forEach(t => {
      const month = t.date.substring(0, 7)
      monthsSet.add(month)
    })
    return Array.from(monthsSet).sort((a, b) => b.localeCompare(a))
  }, [transactionsByPeriod])

  const filteredByTypeAndSearch = useMemo(() => {
    return transactionsByPeriod.filter(t => {
      if (filterType !== 'all' && t.type !== filterType) return false
      if (debouncedSearch && !t.note.toLowerCase().includes(debouncedSearch.toLowerCase()) && !t.category.toLowerCase().includes(debouncedSearch.toLowerCase())) return false
      return true
    })
  }, [transactionsByPeriod, filterType, debouncedSearch])

  // 👇 CARICAMENTO AUTOMATICO DURANTE LA RICERCA
  useEffect(() => {
    if (debouncedSearch.trim() !== '' || filterType !== 'all') {
      setLoadedMonths(availableMonths.length)
    } else {
      setLoadedMonths(1)
    }
  }, [debouncedSearch, filterType, availableMonths.length])

  const monthsToShow = availableMonths.slice(0, loadedMonths)

  const displayedTransactions = useMemo(() => {
    if (monthsToShow.length === 0) return []
    return filteredByTypeAndSearch.filter(t => {
      const month = t.date.substring(0, 7)
      return monthsToShow.includes(month)
    })
  }, [filteredByTypeAndSearch, monthsToShow])

  // 👇 CALCOLO DEI TOTALI COERENTI
  const totals = useMemo(() => {
    const totalIncome = displayedTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0)

    const totalExpense = displayedTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0)

    const balance = transactions
      .reduce((sum, t) => sum + (t.type === 'income' ? t.amount : -t.amount), 0)

    return { totalIncome, totalExpense, balance }
  }, [displayedTransactions, transactions])

  const hasFilter = filterType !== 'all' || debouncedSearch !== '' || periodMode !== 'all'
  const hasNoTransactions = displayedTransactions.length === 0

  const loadNextMonth = () => {
    if (hasMoreMonths) {
      setLoadedMonths(prev => prev + 1)
    }
  }

  const hasMoreMonths = loadedMonths < availableMonths.length

  // 👇 Reset loadedMonths quando cambia il periodo
  useEffect(() => {
    if (debouncedSearch.trim() === '' && filterType === 'all') {
      setLoadedMonths(1)
    }
  }, [periodMode, selectedMonths, customMonth, debouncedSearch, filterType])

  // 👇 Testo descrittivo per il periodo
  const getPeriodLabel = () => {
    if (periodMode === 'all') return 'Tutti'
    if (periodMode === 'months') {
      if (selectedMonths === 1) return 'Ultimo mese'
      if (selectedMonths === 3) return 'Ultimi 3 mesi'
      if (selectedMonths === 6) return 'Ultimi 6 mesi'
      if (selectedMonths === 12) return 'Ultimi 12 mesi'
      return `Ultimi ${selectedMonths} mesi`
    }
    if (periodMode === 'custom') {
      const [year, month] = customMonth.split('-')
      const date = new Date(parseInt(year), parseInt(month) - 1, 1)
      return date.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })
    }
    return 'Tutti'
  }

  const monthOptions = [
    { value: 1, label: '1 mese' },
    { value: 3, label: '3 mesi' },
    { value: 6, label: '6 mesi' },
    { value: 12, label: '12 mesi' },
  ]

  const handlePeriodModeChange = (mode) => {
    setPeriodMode(mode)
    if (mode === 'all') {
      setLoadedMonths(1)
    }
  }

  const formatMonthLabel = (ym) => {
    if (!ym) return '';
    const [year, month] = ym.split('-').map(Number);
    const date = new Date(year, month - 1, 1);
    return date.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
  };

  // 👇 FUNZIONI PER LA MODIFICA DELLE TRANSAZIONI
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
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-[var(--text-primary)]">Transazioni</h2>

      {/* Filtri + ricerca */}
      <div className="flex gap-2 flex-wrap items-center">
        {['all', 'expense', 'income'].map(type => (
          <button
            key={type}
            onClick={() => setFilterType(type)}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
              filterType === type
                ? 'bg-[var(--accent)]/20 text-[var(--accent)] border border-[var(--accent)]/30'
                : 'bg-white/5 text-[var(--text-secondary)] border border-[var(--border)]'
            }`}
          >
            {type === 'all' ? 'Tutti' : type === 'expense' ? 'Spese' : 'Entrate'}
          </button>
        ))}

        <input
          type="text"
          placeholder="Cerca..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-[120px] bg-white/5 border border-[var(--border)] rounded-full px-4 py-1.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
        />

        {/* Selettore periodo */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => handlePeriodModeChange('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
              periodMode === 'all'
                ? 'bg-[var(--accent)]/20 text-[var(--accent)] border border-[var(--accent)]/30'
                : 'bg-white/5 text-[var(--text-secondary)] border border-[var(--border)] hover:text-[var(--text-primary)]'
            }`}
          >
            Tutti
          </button>

          <div className="relative">
            <button
              onClick={() => {
                if (periodMode === 'all') {
                  setPeriodMode('months')
                  setSelectedMonths(3)
                } else if (periodMode === 'months') {
                  const currentIndex = monthOptions.findIndex(o => o.value === selectedMonths)
                  const nextIndex = (currentIndex + 1) % monthOptions.length
                  setSelectedMonths(monthOptions[nextIndex].value)
                } else if (periodMode === 'custom') {
                  setPeriodMode('months')
                  setSelectedMonths(3)
                } else {
                  setPeriodMode('months')
                  setSelectedMonths(3)
                }
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all flex items-center gap-1.5 ${
                periodMode === 'months'
                  ? 'bg-[var(--accent)]/20 text-[var(--accent)] border border-[var(--accent)]/30'
                  : periodMode === 'custom'
                    ? 'bg-[var(--accent)]/20 text-[var(--accent)] border border-[var(--accent)]/30'
                    : 'bg-white/5 text-[var(--text-secondary)] border border-[var(--border)] hover:text-[var(--text-primary)]'
              }`}
            >
              {periodMode === 'months' ? (
                <>
                  📅 {selectedMonths === 1 ? '1 mese' : `${selectedMonths} mesi`}
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                  </svg>
                </>
              ) : periodMode === 'custom' ? (
                <>
                  📅 {getPeriodLabel()}
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                  </svg>
                </>
              ) : (
                '📅 Periodo'
              )}
            </button>

            {(periodMode === 'months' || periodMode === 'custom') && (
              <div className="absolute right-0 top-full mt-1 min-w-[160px] bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl shadow-xl py-1 z-20 overflow-hidden animate-zoom-in">
                <div className="px-3 py-1.5 text-[10px] text-[var(--text-secondary)] uppercase tracking-wider border-b border-[var(--border)]">
                  Periodo
                </div>

                {monthOptions.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => {
                      setPeriodMode('months')
                      setSelectedMonths(opt.value)
                    }}
                    className={`w-full flex items-center justify-between px-4 py-2 text-xs text-[var(--text-primary)] hover:bg-white/5 transition-colors ${
                      periodMode === 'months' && selectedMonths === opt.value
                        ? 'bg-[var(--accent)]/10 text-[var(--accent)]'
                        : ''
                    }`}
                  >
                    <span>{opt.label}</span>
                    {periodMode === 'months' && selectedMonths === opt.value && (
                      <span className="text-[var(--accent)]">✓</span>
                    )}
                  </button>
                ))}

                <div className="border-t border-[var(--border)] my-1" />

                <div className="px-3 py-2">
                  <button
                    onClick={() => setPeriodMode('custom')}
                    className={`w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-xs text-[var(--text-primary)] hover:bg-white/5 transition-colors ${
                      periodMode === 'custom' ? 'bg-[var(--accent)]/10 text-[var(--accent)]' : ''
                    }`}
                  >
                    <span>📅 Mese specifico</span>
                    {periodMode === 'custom' && <span className="text-[var(--accent)]">✓</span>}
                  </button>

                  {periodMode === 'custom' && (
                    <div className="mt-2">
                      <input
                        type="month"
                        value={customMonth}
                        onChange={(e) => setCustomMonth(e.target.value)}
                        className="w-full bg-white/5 border border-[var(--border)] rounded-lg px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
                        autoFocus
                      />
                    </div>
                  )}
                </div>

                <button
                  onClick={() => {
                    setPeriodMode('all')
                    setLoadedMonths(1)
                  }}
                  className="w-full text-left px-4 py-2 text-xs text-[var(--text-secondary)] hover:text-[var(--danger)] hover:bg-white/5 transition-colors border-t border-[var(--border)]"
                >
                  ✕ Rimuovi filtro periodo
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* RIEPILOGO TOTALI */}
      {!hasNoTransactions && (hasFilter) && (
        <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 shadow-lg animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-xs font-medium text-[var(--text-secondary)] uppercase tracking-wider">
                {debouncedSearch ? `"${debouncedSearch}"` : filterType !== 'all' ? `${filterType === 'expense' ? 'Spese' : 'Entrate'}` : 'Totale'}
                {periodMode !== 'all' && ` · ${getPeriodLabel()}`}
              </span>
              <span className={`text-xl font-bold ${totals.balance >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                {formatCurrency(totals.balance)}
              </span>
            </div>

            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-[var(--text-secondary)]">Entrate</span>
                <span className="font-semibold text-[var(--success)]">
                  {formatCurrency(totals.totalIncome)}
                </span>
              </div>
              <div className="w-px h-6 bg-[var(--border)]" />
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-[var(--text-secondary)]">Spese</span>
                <span className="font-semibold text-[var(--danger)]">
                  {formatCurrency(totals.totalExpense)}
                </span>
              </div>
              <div className="w-px h-6 bg-[var(--border)]" />
              <span className="text-[10px] text-[var(--text-secondary)]">
                {displayedTransactions.length} transazioni
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Indicatore dei mesi caricati */}
      {!hasNoTransactions && (
        <div className="text-xs text-[var(--text-secondary)] text-center">
          Mostrando {monthsToShow.length} di {availableMonths.length} mesi
        </div>
      )}

      {/* 👇 Lista transazioni con il callback onUpdate passato */}
      <TransactionList 
        transactions={displayedTransactions} 
        onUpdate={handleEditTransaction} 
      />

      {/* 👇 PULSANTE "CARICA MESE PRECEDENTE" */}
      {hasMoreMonths && !hasNoTransactions && (
        <div className="flex justify-center pt-2 pb-4">
          <button
            onClick={loadNextMonth}
            className="px-5 py-2.5 rounded-full text-sm font-medium bg-white/5 border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/10 transition-all active:scale-95"
          >
            Carica anche {formatMonthLabel(availableMonths[loadedMonths])} ↗
          </button>
        </div>
      )}

      {/* Gestione "Nessun risultato" */}
      {hasNoTransactions && (
        <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-8 text-center shadow-lg">
          <div className="text-4xl mb-3">🔍</div>
          {debouncedSearch ? (
            <p className="text-sm text-[var(--text-secondary)]">
              Nessuna transazione trovata per "<strong>{debouncedSearch}</strong>".
              <br />
              <span className="text-xs">La ricerca ha cercato in tutta la cronologia.</span>
            </p>
          ) : hasFilter ? (
            <p className="text-sm text-[var(--text-secondary)]">
              Nessuna transazione trovata per i filtri selezionati.
            </p>
          ) : loadedMonths < availableMonths.length ? (
            <p className="text-sm text-[var(--text-secondary)]">
              Nessuna transazione nei mesi caricati.
              <br />
              <span className="text-xs">Clicca su "Carica mese precedente" o cerca un termine specifico.</span>
            </p>
          ) : (
            <p className="text-sm text-[var(--text-secondary)]">
              Nessuna transazione registrata.
              <br />
              <span className="text-xs">Inizia ad aggiungere le tue entrate e spese!</span>
            </p>
          )}
        </div>
      )}

      {!hasMoreMonths && !hasNoTransactions && availableMonths.length > 0 && (
        <div className="text-center text-xs text-[var(--text-secondary)] py-4">
          ✅ Tutte le transazioni caricate ({availableMonths.length} mesi)
        </div>
      )}

      {/* 👇 Modale di modifica transazione */}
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
    </div>
  )
}