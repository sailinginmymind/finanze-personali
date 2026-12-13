import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useCategories } from '../context/CategoriesContext'
import { useBudgets } from '../context/BudgetContext'
import { useTransactions } from '../context/TransactionContext'
import { usePrivacy } from '../context/PrivacyContext'
import { formatCurrency, maskCurrency, formatNumber } from '../utils/format'
import { parseFormattedNumber, formatInputValue, sanitizeInputValue } from '../utils/inputFormat'
import { InfoIcon, InfoModal } from './InfoSystem'
import toast from 'react-hot-toast'

const QUICK_DELTAS = [-50, -10, +10, +50]

export default function BudgetManagerModal({ onClose, month: initialMonth }) {
  const { categories } = useCategories()
  const budgetsContext = useBudgets()
  const { getMonthBudgets, setBudget } = budgetsContext
  const { transactions } = useTransactions()
  const { isPrivacyEnabled } = usePrivacy()
  const fmt = isPrivacyEnabled ? maskCurrency : formatCurrency

  const [selectedMonth, setSelectedMonth] = useState(() => {
    if (initialMonth && /^\d{4}-\d{2}$/.test(initialMonth)) return initialMonth
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })

  const [applyToAllMonths, setApplyToAllMonths] = useState(false)
  const [expandedQuickCategory, setExpandedQuickCategory] = useState(null)
  const [inputValues, setInputValues] = useState({})
  const [showInfo, setShowInfo] = useState(false)
  const [isClosedLocally, setIsClosedLocally] = useState(false)
  const modalRef = useRef(null)

  const handleClose = useCallback(() => {
    setShowInfo(false)
    document.body.style.overflow = ''
    setIsClosedLocally(true)
    if (typeof onClose === 'function') {
      onClose()
    }
  }, [onClose])

  useEffect(() => {
    if (isClosedLocally) return
    const original = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (showInfo) {
          setShowInfo(false)
        } else {
          handleClose()
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = original || ''
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [handleClose, showInfo, isClosedLocally])

  useEffect(() => {
    const rawBudgets = getMonthBudgets(selectedMonth) || {}
    const formatted = {}
    Object.entries(rawBudgets).forEach(([cat, amount]) => {
      formatted[cat] = formatInputValue(amount)
    })
    setInputValues(formatted)
    setExpandedQuickCategory(null)
  }, [selectedMonth, getMonthBudgets])

  const knownMonths = useMemo(() => {
    const monthSet = new Set([selectedMonth])

    if (budgetsContext?.budgets && typeof budgetsContext.budgets === 'object') {
      Object.keys(budgetsContext.budgets).forEach((m) => {
        if (/^\d{4}-\d{2}$/.test(m)) monthSet.add(m)
      })
    }

    transactions.forEach((t) => {
      if (typeof t.date === 'string' && /^\d{4}-\d{2}/.test(t.date)) {
        monthSet.add(t.date.slice(0, 7))
      }
    })

    const [selYear] = selectedMonth.split('-').map(Number)
    if (selYear) {
      for (let m = 1; m <= 12; m++) {
        monthSet.add(`${selYear}-${String(m).padStart(2, '0')}`)
      }
    }

    return Array.from(monthSet).sort()
  }, [selectedMonth, budgetsContext, transactions])

  const handlePrevMonth = () => {
    const [y, m] = selectedMonth.split('-').map(Number)
    const d = new Date(y, m - 2, 1)
    setSelectedMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }

  const handleNextMonth = () => {
    const [y, m] = selectedMonth.split('-').map(Number)
    const d = new Date(y, m, 1)
    setSelectedMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }

  const spentByCategory = useMemo(() => {
    const spent = {}
    transactions
      .filter(t => t.type === 'expense' && t.date?.startsWith(selectedMonth))
      .forEach(t => {
        spent[t.category] = (spent[t.category] || 0) + Number(t.amount || 0)
      })
    return spent
  }, [transactions, selectedMonth])

  const summary = useMemo(() => {
    let totalBudget = 0
    let totalSpent = 0
    Object.entries(inputValues).forEach(([cat, value]) => {
      const num = value === '' ? 0 : parseFormattedNumber(value)
      if (num > 0) {
        totalBudget += num
        totalSpent += spentByCategory[cat] || 0
      }
    })
    const pct = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0
    return { totalBudget, totalSpent, pct, isOver: totalSpent > totalBudget }
  }, [inputValues, spentByCategory])

  const handleChange = (category, rawValue) => {
    const clean = sanitizeInputValue(rawValue)
    setInputValues(prev => ({ ...prev, [category]: clean }))
  }

  const handleBlur = (category) => {
    const raw = inputValues[category] || ''
    if (raw === '') {
      setInputValues(prev => ({ ...prev, [category]: '' }))
      return
    }
    const num = parseFormattedNumber(raw)
    if (num > 0) {
      setInputValues(prev => ({ ...prev, [category]: formatNumber(num) }))
    } else {
      setInputValues(prev => ({ ...prev, [category]: '' }))
    }
  }

  const applyDelta = (category, delta) => {
    const currentRaw = inputValues[category] || ''
    const currentNum = currentRaw === '' ? 0 : parseFormattedNumber(currentRaw)
    const nextNum = Math.max(0, Number((currentNum + delta).toFixed(2)))
    setInputValues(prev => ({
      ...prev,
      [category]: nextNum > 0 ? formatNumber(nextNum) : ''
    }))
  }

  const setDirectValue = (category, value) => {
    const num = Math.max(0, Number(value || 0))
    setInputValues(prev => ({
      ...prev,
      [category]: num > 0 ? formatNumber(num) : ''
    }))
  }

  const handleSave = async () => {
    const numericBudgets = {}
    Object.entries(inputValues).forEach(([cat, value]) => {
      numericBudgets[cat] = value === '' ? 0 : Math.max(0, parseFormattedNumber(value))
    })

    const targetMonths = applyToAllMonths ? knownMonths : [selectedMonth]
    const toastId = 'save-budget-toast'

    const operations = []
    targetMonths.forEach((targetMonth) => {
      Object.entries(numericBudgets).forEach(([cat, amount]) => {
        operations.push(setBudget(targetMonth, cat, amount))
      })
    })

    const results = await Promise.allSettled(operations)
    const failedCount = results.filter(r => r.status === 'rejected').length

    if (failedCount === 0) {
      toast.success(
        applyToAllMonths
          ? `✅ Budget salvati su ${targetMonths.length} mesi`
          : '✅ Budget salvati',
        { id: toastId }
      )
      handleClose()
    } else {
      toast.error('❌ Errore salvataggio budget', { id: toastId })
    }
  }

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      handleClose()
    }
  }

  const monthLabel = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number)
    return new Date(y, m - 1, 1).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })
  }, [selectedMonth])

  const expenseCategories = categories.expense || []

  const budgetInfoData = {
    title: 'Budget mensile',
    headerIcon: '🎯',
    intro: 'Imposta **limiti di spesa per categoria** e monitora quanto li stai consumando durante il mese.',
    sections: [
      {
        icon: '📅',
        title: 'Solo questo mese o tutti i mesi',
        body: 'Puoi applicare i valori al **solo mese selezionato** oppure attivare **Tutti i mesi** per estendere i budget a tutti i mesi rilevati.'
      },
      {
        icon: '⚡',
        title: 'Modifica rapida',
        body: 'Clicca **±** su una categoria per aggiungere o togliere importi rapidi (`-50`, `-10`, `+10`, `+50`), impostare soglie rapide o azzerare.'
      },
      {
        icon: '👀',
        title: 'Barre e soglie di consumo',
        body: 'La barra mostra il rapporto tra speso e budget: **verde** sotto l\'80%, **giallo** tra 80% e 100%, **rosso** oltre il 100%.'
      }
    ]
  }

  if (isClosedLocally) return null

  return (
    <>
      {createPortal(
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
          onClick={handleOverlayClick}
        >
          <div
            ref={modalRef}
            className="
              w-full max-w-full sm:max-w-lg
              bg-[var(--bg-secondary)] border border-[var(--border)]
              rounded-3xl shadow-2xl
              max-h-[88dvh]
              flex flex-col overflow-hidden animate-zoom-in
            "
          >
            <div className="flex flex-col flex-1 min-h-0 p-4 sm:p-6 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-6">

              {/* HEADER */}
              <div className="flex items-center justify-between gap-3 mb-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[var(--accent)]/20 flex items-center justify-center shrink-0">
                    <span className="text-base">💰</span>
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] truncate">
                      Budget mensile
                    </h2>
                    <p className="text-[10px] text-[var(--text-secondary)] capitalize truncate">
                      {applyToAllMonths ? `Tutti i mesi (${knownMonths.length}) • focus ${monthLabel}` : monthLabel}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <InfoIcon
                    size="sm"
                    onClick={() => setShowInfo(true)}
                    label="Informazioni sui budget"
                  />
                  <button
                    type="button"
                    onClick={handleClose}
                    className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/10 active:scale-95 text-2xl leading-none transition-all cursor-pointer"
                    aria-label="Chiudi gestione budget"
                  >
                    &times;
                  </button>
                </div>
              </div>

              {/* SELETTORE MESE + MODALITÀ TUTTI I MESI */}
              <div className="bg-white/5 border border-[var(--border)] rounded-xl p-2 mb-3 shrink-0 space-y-2">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/10 transition-colors cursor-pointer"
                    aria-label="Mese precedente"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                    </svg>
                  </button>
                  <span className="text-xs font-semibold text-[var(--text-primary)] capitalize">
                    {monthLabel}
                  </span>
                  <button
                    type="button"
                    onClick={handleNextMonth}
                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/10 transition-colors cursor-pointer"
                    aria-label="Mese successivo"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                    </svg>
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1.5 border-t border-[var(--border)]/60 px-1">
                  <div className="min-w-0 pr-2">
                    <p className="text-xs font-medium text-[var(--text-primary)]">
                      Applica a tutti i mesi
                    </p>
                    <p className="text-[10px] text-[var(--text-secondary)] truncate">
                      {applyToAllMonths
                        ? `Salverà su ${knownMonths.length} mesi invece del solo ${monthLabel}`
                        : `Salva solo per ${monthLabel}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={applyToAllMonths}
                    aria-label="Applica budget a tutti i mesi"
                    onClick={() => setApplyToAllMonths(prev => !prev)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0 cursor-pointer ${
                      applyToAllMonths ? 'bg-[var(--accent)]' : 'bg-white/15'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        applyToAllMonths ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* RIEPILOGO TOTALE */}
              {(summary.totalBudget > 0 || summary.totalSpent > 0) && (
                <div className="bg-white/5 border border-[var(--border)] rounded-xl p-3 mb-3 shrink-0">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="min-w-0">
                      <p className="text-[9px] uppercase font-bold text-[var(--text-secondary)] tracking-wider">Budget</p>
                      <p className="text-sm font-black text-[var(--text-primary)] tabular-nums truncate">{fmt(summary.totalBudget)}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[9px] uppercase font-bold text-[var(--text-secondary)] tracking-wider">Speso</p>
                      <p className={`text-sm font-black tabular-nums truncate ${summary.isOver ? 'text-[var(--danger)]' : 'text-[var(--text-primary)]'}`}>{fmt(summary.totalSpent)}</p>
                    </div>
                    <div className="min-w-0 text-right">
                      <p className="text-[9px] uppercase font-bold text-[var(--text-secondary)] tracking-wider">Uso</p>
                      <p className={`text-sm font-black tabular-nums ${summary.isOver ? 'text-[var(--danger)]' : summary.pct > 80 ? 'text-[var(--warning)]' : 'text-[var(--success)]'}`}>
                        {summary.pct.toFixed(0)}%
                      </p>
                    </div>
                  </div>
                  {summary.totalBudget > 0 && (
                    <div className="w-full h-1.5 bg-black/20 rounded-full overflow-hidden mt-2">
                      <div
                        className={`h-full rounded-full transition-all ${
                          summary.isOver ? 'bg-[var(--danger)]' : summary.pct > 80 ? 'bg-[var(--warning)]' : 'bg-[var(--success)]'
                        }`}
                        style={{ width: `${Math.min(summary.pct, 100)}%` }}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* LISTA CATEGORIE DI SPESA */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain -mx-1 px-1 space-y-2">
                <p className="text-[10px] uppercase font-bold text-[var(--text-secondary)] tracking-wider mb-1 px-1">
                  Categorie di spesa ({expenseCategories.length})
                </p>

                {expenseCategories.length === 0 ? (
                  <div className="text-center py-8 text-[var(--text-secondary)] text-sm">
                    Nessuna categoria di spesa. Aggiungine una in "Gestione categorie".
                  </div>
                ) : (
                  expenseCategories.map(cat => {
                    const spent = spentByCategory[cat.name] || 0
                    const rawVal = inputValues[cat.name]
                    const budget = rawVal === '' || rawVal === undefined
                      ? 0
                      : parseFormattedNumber(rawVal)
                    const pct = budget > 0 ? (spent / budget) * 100 : 0
                    const isOver = budget > 0 && spent > budget
                    const hasBudget = budget > 0
                    const isQuickOpen = expandedQuickCategory === cat.name

                    return (
                      <div
                        key={cat.name}
                        className="bg-white/5 border border-[var(--border)]/50 rounded-xl p-3 hover:bg-white/10 transition-colors"
                      >
                        <div className="flex items-center gap-2 mb-2">
                          <div
                            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-sm"
                            style={{ backgroundColor: `${cat.color}25` }}
                            aria-hidden="true"
                          >
                            {cat.emoji}
                          </div>
                          <span className="flex-1 text-sm font-medium text-[var(--text-primary)] truncate">
                            {cat.name}
                          </span>
                          {hasBudget && (
                            <span className={`text-[10px] font-bold tabular-nums px-2 py-0.5 rounded-full shrink-0 ${
                              isOver
                                ? 'bg-[var(--danger)]/20 text-[var(--danger)]'
                                : pct > 80
                                  ? 'bg-[var(--warning)]/20 text-[var(--warning)]'
                                  : 'bg-[var(--success)]/20 text-[var(--success)]'
                            }`}>
                              {pct.toFixed(0)}%
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-[var(--text-secondary)] shrink-0">Budget</span>
                          <input
                            type="text"
                            inputMode="decimal"
                            placeholder="0,00"
                            value={inputValues[cat.name] || ''}
                            onChange={(e) => handleChange(cat.name, e.target.value)}
                            onBlur={() => handleBlur(cat.name)}
                            className="flex-1 min-w-0 bg-white/5 border border-[var(--border)] rounded-lg px-3 py-1.5 text-sm text-[var(--text-primary)] text-right tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
                            aria-label={`Budget per ${cat.name}`}
                          />
                          <button
                            type="button"
                            onClick={() => setExpandedQuickCategory(isQuickOpen ? null : cat.name)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors shrink-0 cursor-pointer ${
                              isQuickOpen
                                ? 'bg-[var(--accent)] text-[var(--bg-primary)] border-[var(--accent)]'
                                : 'bg-white/5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-[var(--border)] hover:bg-white/10'
                            }`}
                            aria-label={`Modifica rapida budget per ${cat.name}`}
                            title="Modifica rapida"
                          >
                            ±
                          </button>
                        </div>

                        {isQuickOpen && (
                          <div className="mt-2 pt-2 border-t border-[var(--border)]/60 space-y-2 animate-fade-in">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {QUICK_DELTAS.map((delta) => (
                                <button
                                  key={delta}
                                  type="button"
                                  onClick={() => applyDelta(cat.name, delta)}
                                  className="px-2 py-1 rounded-lg text-[11px] font-semibold tabular-nums bg-white/5 hover:bg-white/15 text-[var(--text-primary)] border border-[var(--border)] transition-colors cursor-pointer"
                                >
                                  {delta > 0 ? `+${delta}` : delta}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => setDirectValue(cat.name, 0)}
                                className="ml-auto px-2 py-1 rounded-lg text-[11px] font-medium bg-[var(--danger)]/15 hover:bg-[var(--danger)]/25 text-[var(--danger)] transition-colors cursor-pointer"
                              >
                                Azzera
                              </button>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-[var(--text-secondary)]">Rapidi:</span>
                              {[100, 250, 500].map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => setDirectValue(cat.name, preset)}
                                  className="px-2 py-0.5 rounded-md text-[10px] font-medium tabular-nums bg-white/5 hover:bg-[var(--accent)]/20 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                                >
                                  {preset} €
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {hasBudget && (
                          <>
                            <div className="w-full h-1.5 bg-black/20 rounded-full overflow-hidden mt-2">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  isOver ? 'bg-[var(--danger)]' : pct > 80 ? 'bg-[var(--warning)]' : cat.color
                                }`}
                                style={{ width: `${Math.min(pct, 100)}%` }}
                              />
                            </div>
                            <div className="flex items-center justify-between mt-1.5 text-[10px]">
                              <span className={`font-medium tabular-nums ${isOver ? 'text-[var(--danger)]' : 'text-[var(--text-secondary)]'}`}>
                                {isOver ? 'Sforato di ' : 'Speso '}
                                {fmt(isOver ? spent - budget : spent)}
                              </span>
                              <span className={`font-medium tabular-nums ${isOver ? 'text-[var(--danger)]' : 'text-[var(--text-secondary)]'}`}>
                                {isOver
                                  ? `Budget ${fmt(budget)}`
                                  : `Rimangono ${fmt(budget - spent)}`}
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                    )
                  })
                )}
              </div>

              {/* FOOTER */}
              <div className="flex gap-2 mt-3 pt-3 border-t border-[var(--border)] shrink-0">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 px-4 py-2.5 rounded-full text-sm font-medium bg-white/5 text-[var(--text-primary)] hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Annulla
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="flex-1 px-4 py-2.5 rounded-full text-sm font-medium bg-[var(--accent)] text-[var(--bg-primary)] hover:bg-[var(--accent-hover)] transition-colors active:scale-95 cursor-pointer"
                >
                  💾 {applyToAllMonths ? 'Salva su tutti i mesi' : 'Salva budget'}
                </button>
              </div>

            </div>
          </div>
        </div>,
        document.body
      )}

      {showInfo && createPortal(
        <InfoModal info={budgetInfoData} onClose={() => setShowInfo(false)} />,
        document.body
      )}
    </>
  )
}