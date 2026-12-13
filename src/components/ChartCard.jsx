import { useState, useMemo, memo } from 'react'
import { useNavigate } from 'react-router-dom'
import { createPortal } from 'react-dom'
import { useTransactions } from '../context/TransactionContext'
import { useCategories } from '../context/CategoriesContext'
import { usePrivacy } from '../context/PrivacyContext'
import { formatCurrency, maskCurrency } from '../utils/format'
import CategoryHistoryModal from './CategoryHistoryModal'
import { InfoIcon } from './InfoSystem'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts'

const CustomBarTooltip = memo(({ active, payload }) => {
  const { isPrivacyEnabled } = usePrivacy()
  const fmt = isPrivacyEnabled ? maskCurrency : formatCurrency
  if (active && payload && payload.length) {
    const data = payload[0].payload
    return (
      <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl p-3 shadow-xl text-sm">
        <p className="text-[var(--text-primary)] font-medium flex items-center gap-2">
          <span className="text-lg" aria-hidden="true">{data.emoji}</span> {data.name}
        </p>
        <p className="text-[var(--text-secondary)] mt-1 tabular-nums">{fmt(data.value)}</p>
        <p className="text-[10px] text-[var(--text-secondary)] mt-1 opacity-70">
          Clicca per vedere i movimenti
        </p>
      </div>
    )
  }
  return null
})
CustomBarTooltip.displayName = 'CustomBarTooltip'

export default function ChartCard({ onInfo }) {
  const navigate = useNavigate()
  const { transactions, filteredTransactions, monthFilter } = useTransactions()
  const { categories } = useCategories()
  const { isPrivacyEnabled } = usePrivacy()
  const fmt = isPrivacyEnabled ? maskCurrency : formatCurrency

  const [activeTab, setActiveTab] = useState('expense')
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [historyTab, setHistoryTab] = useState('transactions')

  const stats = useMemo(() => {
    const expenseByCategory = categories.expense
      .map(cat => {
        const value = filteredTransactions.filter(t => t.type === 'expense' && t.category === cat.name).reduce((s, t) => s + Number(t.amount || 0), 0)
        return { name: cat.name, value, color: cat.color, emoji: cat.emoji, type: 'expense' }
      })
      .filter(c => c.value > 0)
      .sort((a, b) => b.value - a.value)

    const incomeByCategory = categories.income
      .map(cat => ({
        name: cat.name,
        value: filteredTransactions.filter(t => t.type === 'income' && t.category === cat.name).reduce((s, t) => s + Number(t.amount || 0), 0),
        color: cat.color,
        emoji: cat.emoji,
        type: 'income'
      }))
      .filter(c => c.value > 0)
      .sort((a, b) => b.value - a.value)

    return { expenseByCategory, incomeByCategory }
  }, [filteredTransactions, categories])

  const currentData = activeTab === 'expense' ? stats.expenseByCategory : stats.incomeByCategory

  const categoryHistory = useMemo(() => {
    if (!selectedCategory) return []
    const { name, type } = selectedCategory
    const now = new Date()
    const result = []
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const label = d.toLocaleDateString('it-IT', { month: 'short', year: 'numeric' })
      const total = transactions
        .filter(t => t.date && t.date.startsWith(key) && t.category === name && t.type === type)
        .reduce((s, t) => s + Number(t.amount || 0), 0)
      result.push({ month: label, value: total })
    }
    return result
  }, [selectedCategory, transactions])

  const categoryTransactions = useMemo(() => {
    if (!selectedCategory) return []
    const { name, type } = selectedCategory
    let scoped
    if (monthFilter === 'all') {
      const now = new Date()
      const cutoff = new Date(now.getFullYear(), now.getMonth() - 11, 1)
      const cutoffStr = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}`
      scoped = transactions.filter(t => t.date && t.date.substring(0, 7) >= cutoffStr)
    } else {
      scoped = filteredTransactions
    }
    return scoped
      .filter(t => t.category === name && t.type === type)
      .sort((a, b) => {
        const cmp = (b.date || '').localeCompare(a.date || '')
        if (cmp !== 0) return cmp
        return (b.created_at || '').localeCompare(a.created_at || '')
      })
  }, [selectedCategory, transactions, filteredTransactions, monthFilter])

  const groupedCategoryTransactions = useMemo(() => {
    const groups = {}
    categoryTransactions.forEach(t => {
      const key = (t.date || '').substring(0, 7)
      if (!groups[key]) groups[key] = []
      groups[key].push(t)
    })
    return Object.entries(groups)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([month, items]) => ({ month, items }))
  }, [categoryTransactions])

  const categoryTransactionsTotal = useMemo(
    () => categoryTransactions.reduce((s, t) => s + Number(t.amount || 0), 0),
    [categoryTransactions]
  )

  const categoryPeriodLabel = useMemo(() => {
    if (monthFilter === 'all') return 'Ultimi 12 mesi'
    const [y, m] = monthFilter.split('-').map(Number)
    return new Date(y, m - 1, 1).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })
  }, [monthFilter])

  const handleBarClick = (entry) => {
    const data = entry?.payload ?? entry
    if (!data?.name) return
    setSelectedCategory({
      name: data.name,
      type: data.type || (activeTab === 'expense' ? 'expense' : 'income'),
      emoji: data.emoji,
      color: data.color
    })
    setHistoryTab('transactions')
  }

  return (
    <>
      <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-lg">
        {/* Header con tab + info + pulsante analytics */}
        <div className="flex items-center justify-between mb-4 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex gap-2">
              <button
                onClick={() => setActiveTab('expense')}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                  activeTab === 'expense' ? 'bg-[var(--danger)]/20 text-[var(--danger)]' : 'bg-white/5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                aria-label="Mostra spese"
              >
                Spese
              </button>
              <button
                onClick={() => setActiveTab('income')}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                  activeTab === 'income' ? 'bg-[var(--success)]/20 text-[var(--success)]' : 'bg-white/5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                aria-label="Mostra entrate"
              >
                Entrate
              </button>
            </div>
            <InfoIcon
              size="sm"
              onClick={() => onInfo?.({
                title: 'Spese per categoria',
                headerIcon: '📊',
                intro: 'Una panoramica visiva di come si distribuiscono le tue spese (o entrate) per categoria nel periodo selezionato.',
                sections: [
                  { icon: '👀', title: 'Cosa stai guardando', body: 'Barre orizzontali: ogni barra è una **categoria**, la sua lunghezza è proporzionale a quanto hai speso in quella categoria nel periodo. Ordinate dalla più alta alla più bassa.' },
                  { icon: '👆', title: 'Clic sulla barra', body: 'Clicca su una barra per aprire il **dettaglio dei movimenti** di quella categoria, con due tab: **Transazioni** (elenco completo) e **Andamento** (grafico 12 mesi). Funziona anche su mobile con un tap.' },
                  { icon: '🔀', title: 'Le due tab in alto', body: '**Spese** mostra solo le uscite. **Entrate** mostra solo le entrate. Sono due viste separate: usale per indagare su ciascun lato.' },
                  { icon: '🎯', title: 'A cosa serve', body: 'Vedere in un colpo **dove vanno i tuoi soldi** e quanto pesa ogni categoria. È il tuo "drill-down" rapido: clic sulla categoria, vedi i singoli movimenti.' }
                ]
              })}
              label="Informazioni sul grafico categorie"
            />
          </div>
          <button
            onClick={() => navigate('/analytics')}
            className="flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors px-2 sm:px-3 py-1.5 rounded-full hover:bg-[var(--accent)]/10 shrink-0"
            aria-label="Vedi analisi dettagliata"
          >
            <span className="text-sm">📊</span>
            <span className="hidden sm:inline">Analisi dettagliata</span>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
          </button>
        </div>

        {currentData.length === 0 ? (
          <p className="text-[var(--text-secondary)] text-center py-8 text-sm">
            Nessuna {activeTab === 'expense' ? 'spesa' : 'entrata'} nel periodo selezionato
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
                <Bar
                  dataKey="value"
                  radius={[0, 8, 8, 0]}
                  isAnimationActive={false}
                  barSize={24}
                  onClick={handleBarClick}
                  style={{ cursor: 'pointer' }}
                >
                  {currentData.map((entry, idx) => (
                    <Cell key={idx} fill={`url(#barGrad-${activeTab}-${idx})`} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {currentData.length > 0 && (
          <p className="text-[10px] text-[var(--text-secondary)] text-center mt-2 opacity-70">
            Clicca una barra per vedere i movimenti della categoria
          </p>
        )}
      </div>

      {selectedCategory && createPortal(
        <CategoryHistoryModal
          category={selectedCategory}
          transactions={categoryTransactions}
          groupedTransactions={groupedCategoryTransactions}
          total={categoryTransactionsTotal}
          periodLabel={categoryPeriodLabel}
          history={categoryHistory}
          activeTab={historyTab}
          onChangeTab={setHistoryTab}
          onClose={() => setSelectedCategory(null)}
          onGoToTransactions={() => {
            setSelectedCategory(null)
            navigate('/transactions')
          }}
          fmt={fmt}
        />,
        document.body
      )}
    </>
  )
}