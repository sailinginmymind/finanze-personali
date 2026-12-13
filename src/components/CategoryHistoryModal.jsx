import { useEffect } from 'react'

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'
// ============================================================
// UTILITY DI FORMATTAZIONE (locali al modale)
// ============================================================
export function formatTxDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(`${dateStr}T00:00:00`)
  return d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatMonthHeader(ym) {
  if (!ym) return ''
  const [y, m] = ym.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })
}

// ============================================================
// MODALE STORICO CATEGORIA (condiviso Analytics + Dashboard)
// ============================================================
export default function CategoryHistoryModal({
  category,
  transactions,
  groupedTransactions,
  total,
  periodLabel,
  history,
  activeTab,
  onChangeTab,
  onClose,
  onGoToTransactions,
  fmt
}) {
  useEffect(() => {
    const original = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = original }
  }, [])

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-md flex items-end sm:items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="
          w-full max-w-full sm:max-w-2xl
          max-h-[85vh] max-h-[85dvh] sm:max-h-[88dvh]
          bg-[var(--bg-secondary)] border border-[var(--border)]
          rounded-3xl
          shadow-2xl flex flex-col overflow-hidden animate-zoom-in
        "
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col flex-1 min-h-0 p-4 sm:p-6 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-6">
          {/* Header */}
          <div className="flex justify-between items-start gap-3 mb-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div
                className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: `${category.color}25` }}
              >
                <span className="text-xl">{category.emoji}</span>
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] truncate">
                  {category.name}
                </h3>
                <p className="text-[10px] sm:text-xs text-[var(--text-secondary)] truncate">
                  <span className={category.type === 'income' ? 'text-[var(--success)]' : 'text-[var(--danger)]'}>
                    {category.type === 'income' ? 'Entrata' : 'Spesa'}
                  </span>
                  {' · '}
                  {transactions.length} movimenti
                  {' · '}
                  <span className={`font-bold ${category.type === 'income' ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                    {category.type === 'income' ? '+' : '-'}{fmt(total)}
                  </span>
                </p>
                <p className="text-[9px] text-[var(--text-secondary)] opacity-70 mt-0.5 truncate">
                  {periodLabel}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-3xl leading-none p-1 shrink-0"
              aria-label="Chiudi"
            >
              &times;
            </button>
          </div>

          {/* Tab interne */}
          <div className="grid grid-cols-2 gap-1 bg-black/20 p-1 rounded-xl mb-3 shrink-0">
            <button
              onClick={() => onChangeTab('transactions')}
              className={`flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-xs font-bold transition-all min-w-0 ${
                activeTab === 'transactions'
                  ? 'bg-[var(--accent)] text-[var(--bg-primary)] shadow-md'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="truncate">📋 Transazioni</span>
            </button>
            <button
              onClick={() => onChangeTab('chart')}
              className={`flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-xs font-bold transition-all min-w-0 ${
                activeTab === 'chart'
                  ? 'bg-[var(--accent)] text-[var(--bg-primary)] shadow-md'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="truncate">📊 Andamento</span>
            </button>
          </div>

          {/* Contenuto scrollabile */}
          <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain -mx-1 px-1">
            {activeTab === 'transactions' ? (
              transactions.length > 0 ? (
                <div className="space-y-3">
                  {groupedTransactions.map(group => (
                    <div key={group.month}>
                      <p className="sticky top-0 z-10 bg-[var(--bg-secondary)] border-b border-[var(--border)]/40 text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] py-1.5 mb-1">
                        {formatMonthHeader(group.month)}
                      </p>
                      <div className="divide-y divide-[var(--border)]">
                        {group.items.map(t => {
                          const isIncome = t.type === 'income'
                          return (
                            <div key={t.id} className="py-2.5 flex items-center justify-between gap-3 min-w-0">
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <div
                                  className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                                  style={{ backgroundColor: `${category.color}20` }}
                                >
                                  <span className="text-sm">{category.emoji}</span>
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                                    {t.note || <span className="italic opacity-50">Senza nota</span>}
                                  </p>
                                  <p className="text-[10px] text-[var(--text-secondary)] truncate">
                                    {formatTxDate(t.date)}
                                  </p>
                                </div>
                              </div>
                              <span className={`text-sm font-bold shrink-0 tabular-nums ${isIncome ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                                {isIncome ? '+' : '-'}{fmt(t.amount)}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="text-4xl mb-2">📭</div>
                  <p className="text-sm text-[var(--text-secondary)]">
                    Nessuna transazione in questa categoria
                  </p>
                  <p className="text-[10px] text-[var(--text-secondary)] opacity-70 mt-1">
                    {periodLabel}
                  </p>
                </div>
              )
            ) : (
              <div className="pt-1">
                <div
                  className="h-64 sm:h-72 w-full select-none"
                  style={{ userSelect: 'none', WebkitUserSelect: 'none', MozUserSelect: 'none' }}
                  onMouseDown={(e) => { if (e.detail > 1) e.preventDefault() }}
                >
                  {history && history.some(h => h.value > 0) ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={history} margin={{ top: 5, right: 10, left: 0, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.3} />
                        <XAxis
                          dataKey="month"
                          tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                          angle={-45}
                          textAnchor="end"
                          interval={0}
                          height={60}
                        />
                        <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                        <Tooltip
                          content={({ active, payload, label }) => {
                            if (active && payload?.length) {
                              return (
                                <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl p-2 shadow-lg text-xs">
                                  <p className="font-medium text-[var(--text-primary)]">{label}</p>
                                  <p className="text-[var(--text-secondary)]">{fmt(payload[0].value)}</p>
                                </div>
                              )
                            }
                            return null
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="value"
                          stroke="var(--accent)"
                          strokeWidth={2}
                          dot={{ r: 4, fill: 'var(--accent)' }}
                          activeDot={{ r: 6 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                      <div className="text-4xl mb-2">📈</div>
                      <p className="text-sm text-[var(--text-secondary)]">
                        Nessun dato negli ultimi 12 mesi
                      </p>
                    </div>
                  )}
                </div>
                <p className="text-[10px] text-[var(--text-secondary)] text-center mt-1">
                  Andamento ultimi 12 mesi
                </p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex gap-2 mt-3 pt-3 border-t border-[var(--border)] shrink-0">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-full text-sm font-medium bg-white/5 text-[var(--text-primary)] hover:bg-white/10 transition-colors"
            >
              Chiudi
            </button>
            <button
              onClick={onGoToTransactions}
              className="flex-1 px-4 py-2.5 rounded-full text-sm font-medium bg-[var(--accent)] text-[var(--bg-primary)] hover:bg-[var(--accent-hover)] transition-colors"
            >
              Tutte le transazioni →
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}