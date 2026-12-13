import { useState, useMemo, useCallback, memo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { createPortal } from 'react-dom'
import { useTransactions } from '../context/TransactionContext'
import { useCategories } from '../context/CategoriesContext'
import { usePrivacy } from '../context/PrivacyContext'
import { useBudgets } from '../context/BudgetContext'
import { useTransactionPatterns } from '../hooks/useTransactionPatterns'
import { formatCurrency, maskCurrency } from '../utils/format'
import MonthSelector from '../components/MonthSelector'
import { InfoIcon, InfoModal, renderInline, SECTION_COLORS } from '../components/InfoSystem'
import CategoryHistoryModal from '../components/CategoryHistoryModal'
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ComposedChart,
  Area
} from 'recharts'

// ============================================================
// COLORI FISSI
// ============================================================
const COLORS = {
  income: 'var(--success)',
  expense: 'var(--danger)',
  balance: 'var(--accent)',
  savings: 'var(--success)',
  warning: '#F59E0B',
  pie: ['#EF4444', '#F97316', '#F59E0B', '#84CC16', '#10B981', '#06B6D4', '#3B82F6', '#8B5CF6', '#EC4899', '#64748B']
}

// ============================================================
// MARKDOWN INLINE (per i testi delle info)
// Supporta **grassetto**, *corsivo* e `codice`
// ============================================================

// ============================================================
// KPI / MINISTAT
// ============================================================
const KpiCard = memo(({ icon, label, value, color, subtext }) => (
  <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-sm transition-colors min-w-0">
    <div className="flex items-center justify-between">
      <span className="text-[10px] sm:text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider flex items-center gap-1.5">
        <span className="text-sm sm:text-base">{icon}</span> {label}
      </span>
    </div>
    <p className={`text-lg sm:text-2xl font-black mt-1 truncate tabular-nums leading-tight ${color}`}>
      {value}
    </p>
    {subtext && (
      <p className="text-[10px] sm:text-[11px] text-[var(--text-secondary)] font-medium mt-0.5 truncate">
        {subtext}
      </p>
    )}
  </div>
))
KpiCard.displayName = 'KpiCard'

const MiniStat = memo(({ icon, label, value, subtext, color = 'text-[var(--text-primary)]', onInfo }) => (
  <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl p-3 sm:p-3.5 shadow-sm min-w-0">
    <div className="flex items-center gap-1.5 mb-1">
      <span className="text-xs">{icon}</span>
      <span className="text-[9px] sm:text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider truncate flex-1">{label}</span>
      {onInfo && <InfoIcon onClick={onInfo} label={`Informazioni su ${label}`} />}
    </div>
    <p className={`text-sm sm:text-base font-black tabular-nums truncate ${color}`}>{value}</p>
    {subtext && <p className="text-[9px] text-[var(--text-secondary)] mt-0.5 truncate">{subtext}</p>}
  </div>
))
MiniStat.displayName = 'MiniStat'

// ============================================================
// TOOLTIP
// ============================================================
const CustomTooltip = memo(({ active, payload, label, fmt }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl p-3 shadow-xl text-xs min-w-[140px] z-50">
      <p className="text-[var(--text-secondary)] font-bold border-b border-[var(--border)] pb-1 uppercase tracking-widest text-[9px]">{label}</p>
      {payload.map((item, idx) => {
        const isIncome = item.dataKey === 'income' || item.name?.toLowerCase().includes('entrat')
        const isExpense = item.dataKey === 'expense' || item.name?.toLowerCase().includes('spes')
        const textColor = isIncome ? 'text-[var(--success)]' : isExpense ? 'text-[var(--danger)]' : 'text-[var(--text-primary)]'
        return (
          <div key={idx} className="flex items-center justify-between gap-3 py-0.5">
            <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
              {item.name}:
            </span>
            <span className={`font-bold ${textColor}`}>{isIncome ? '+' : isExpense ? '-' : ''}{fmt(item.value)}</span>
          </div>
        )
      })}
    </div>
  )
})
CustomTooltip.displayName = 'CustomTooltip'

const SavingsRateTooltip = memo(({ active, payload, label, fmt }) => {
  if (!active || !payload?.length) return null
  const data = payload[0].payload
  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl p-3 shadow-xl text-xs min-w-[140px] z-50">
      <p className="text-[var(--text-primary)] font-bold text-sm">{label}</p>
      <div className="flex items-center justify-between gap-3 pt-1.5 border-t border-[var(--border)]">
        <span className="text-[var(--text-secondary)]">Risparmio:</span>
        <span className="font-bold text-[var(--success)]">{data.savingsRate.toFixed(1)}%</span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[var(--text-secondary)]">Saldo cumulativo:</span>
        <span className={`font-bold ${data.balance >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>{fmt(data.balance)}</span>
      </div>
    </div>
  )
})
SavingsRateTooltip.displayName = 'SavingsRateTooltip'

const PieTooltip = memo(({ active, payload, fmt }) => {
  if (!active || !payload?.length) return null
  const data = payload[0].payload
  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl p-3 shadow-xl text-xs min-w-[140px] z-50">
      <p className="text-[var(--text-primary)] font-bold text-sm flex items-center gap-1.5">
        <span>{data.emoji}</span> {data.name}
      </p>
      <div className="flex items-center justify-between gap-3 pt-1.5 border-t border-[var(--border)]">
        <span className="text-[var(--text-secondary)]">Importo:</span>
        <span className="font-bold text-[var(--danger)]">-{fmt(data.value)}</span>
      </div>
    </div>
  )
})
PieTooltip.displayName = 'PieTooltip'

// ============================================================
// INSIGHTS
// ============================================================
function InsightsList({ insights, onInfo }) {
  if (!insights?.length) return null
  const colorMap = {
    success: 'border-[var(--success)]/30 bg-[var(--success)]/5',
    warning: 'border-[var(--warning)]/30 bg-[var(--warning)]/5',
    danger: 'border-[var(--danger)]/30 bg-[var(--danger)]/5',
    info: 'border-[var(--accent)]/30 bg-[var(--accent)]/5'
  }
  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-3">
        <h3 className="text-sm font-extrabold text-[var(--text-primary)] flex items-center gap-2">
          <span>💡</span> Insight del periodo
        </h3>
        <InfoIcon
          onClick={() => onInfo({
            title: 'Insight automatici',
            intro: 'Frasi generate analizzando le tue transazioni, per evidenziare cose che un numero da solo non racconta.',
            sections: [
              {
                icon: '👀',
                title: 'Cosa stai guardando',
                body: 'Fino a 4 osservazioni scelte tra: variazione delle spese vs mese scorso (sopra il 10%), categoria dominante (sopra il 40% del totale), anomalie per categoria (variazioni sopra il 30%), giorni senza spese, stato dei budget.'
              },
              {
                icon: '🎯',
                title: 'A cosa serve',
                body: 'Sono un "riassunto intelligente" del tuo mese. Invece di leggere 6 grafici, leggi 3-4 frasi che ti dicono dove guardare. Utile se apri Analytics di fretta.'
              },
              {
                icon: '💡',
                title: 'Come leggerlo',
                body: 'Il colore indica il tono: verde = positivo (meno spese, budget rispettati), giallo = attenzione, rosso = azione consigliata. Cambiano in base al periodo selezionato.'
              }
            ]
          })}
          label="Informazioni sugli insight"
        />
      </div>
      <div className="space-y-2">
        {insights.map((ins, i) => (
          <div key={i} className={`flex items-start gap-2.5 p-2.5 rounded-xl border ${colorMap[ins.type] || colorMap.info}`}>
            <span className="text-base shrink-0 leading-none mt-0.5">{ins.icon}</span>
            <p className="text-xs text-[var(--text-primary)] leading-relaxed">{ins.text}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

function formatHeatmapAmount(amount) {
  if (!amount || amount <= 0) return ''
  if (amount >= 1000) {
    const k = amount / 1000
    return k >= 10 ? `${Math.round(k)}k` : `${k.toFixed(1).replace('.', ',')}k`
  }
  if (amount >= 200) {
    return `${Math.round(amount)}€`
  }
  if (amount >= 50) {
    const rounded = Math.round(amount * 10) / 10
    return Number.isInteger(rounded)
      ? `${rounded}€`
      : `${rounded.toFixed(1).replace('.', ',')}€`
  }
  const hasCents = Math.round(amount * 100) % 100 !== 0
  return hasCents
    ? `${amount.toFixed(2).replace('.', ',')}€`
    : `${Math.round(amount)}€`
}

function getAmountTierStyles(amount, max) {
  if (!amount || amount <= 0) {
    return {
      cellBg: 'rgba(255,255,255,0.03)',
      cellText: 'var(--text-secondary)',
      dayClass: 'text-sm sm:text-base font-bold',
      amountClass: 'text-[9px] sm:text-[10px] font-normal opacity-30'
    }
  }

  const ratio = amount / Math.max(max, 1)

  // Fascia 6: Picco massimo (>= 85% del max)
  if (ratio >= 0.85) {
    return {
      cellBg: 'rgba(196, 85, 77, 1)',
      cellText: 'white',
      dayClass: 'text-base sm:text-lg font-black',
      amountClass: 'text-[10px] sm:text-[11px] font-black tracking-tight'
    }
  }

  // Fascia 5: Alta (65% - 84%)
  if (ratio >= 0.65) {
    return {
      cellBg: 'rgba(196, 85, 77, 0.82)',
      cellText: 'white',
      dayClass: 'text-sm sm:text-base font-black',
      amountClass: 'text-[10px] sm:text-[11px] font-extrabold'
    }
  }

  // Fascia 4: Medio-alta (45% - 64%)
  if (ratio >= 0.45) {
    return {
      cellBg: 'rgba(196, 85, 77, 0.64)',
      cellText: 'white',
      dayClass: 'text-sm sm:text-base font-extrabold',
      amountClass: 'text-[9px] sm:text-[10px] font-bold'
    }
  }

  // Fascia 3: Media (25% - 44%)
  if (ratio >= 0.25) {
    return {
      cellBg: 'rgba(196, 85, 77, 0.46)',
      cellText: 'white',
      dayClass: 'text-sm sm:text-base font-bold',
      amountClass: 'text-[9px] sm:text-[10px] font-semibold'
    }
  }

  // Fascia 2: Contenuta (10% - 24%)
  if (ratio >= 0.1) {
    return {
      cellBg: 'rgba(196, 85, 77, 0.30)',
      cellText: 'white',
      dayClass: 'text-sm sm:text-base font-bold',
      amountClass: 'text-[9px] font-medium opacity-90'
    }
  }

  // Fascia 1: Micro-spesa (< 10% del max)
  return {
    cellBg: 'rgba(196, 85, 77, 0.17)',
    cellText: 'white',
    dayClass: 'text-sm sm:text-base font-semibold',
    amountClass: 'text-[9px] font-normal opacity-80'
  }
}

// ============================================================
// HEATMAP CALENDARIO (cliccabile)
// ============================================================
function CalendarHeatmap({ transactions, month, fmt, onInfo }) {
  const [selectedDay, setSelectedDay] = useState(null)
  const [y, m] = month.split('-').map(Number)
  const daysInMonth = new Date(y, m, 0).getDate()
  const firstDay = new Date(y, m - 1, 1).getDay()
  const offset = firstDay === 0 ? 6 : firstDay - 1

  const dailyData = useMemo(() => {
    const arr = Array.from({ length: daysInMonth }, () => ({ total: 0, items: [] }))
    transactions
      .filter(t => t.type === 'expense')
      .forEach(t => {
        const d = parseInt(t.date.split('-')[2])
        if (d >= 1 && d <= daysInMonth) {
          arr[d - 1].total += Number(t.amount || 0)
          arr[d - 1].items.push(t)
        }
      })
    return arr
  }, [transactions, daysInMonth])

  const max = Math.max(...dailyData.map(d => d.total), 1)
  const monthTotal = useMemo(
    () => dailyData.reduce((sum, d) => sum + d.total, 0),
    [dailyData]
  )

  const cells = []
  for (let i = 0; i < offset; i++) cells.push(<div key={`e-${i}`} className="min-h-[52px] sm:min-h-[60px]" />)
  for (let d = 1; d <= daysInMonth; d++) {
    const day = dailyData[d - 1]
    const isSelected = selectedDay === d
    const tier = getAmountTierStyles(day.total, max)
    const miniAmount = formatHeatmapAmount(day.total)

    cells.push(
      <button
        key={d}
        onClick={() => setSelectedDay(d)}
        className={`min-h-[52px] sm:min-h-[60px] rounded-md px-0.5 py-1 flex flex-col items-center justify-center tabular-nums transition-all active:scale-90 cursor-pointer ring-offset-1 ring-offset-[var(--bg-secondary)] ${isSelected ? 'ring-2 ring-[var(--accent)]' : 'hover:scale-105'}`}
        style={{
          backgroundColor: tier.cellBg,
          color: tier.cellText
        }}
        aria-label={`${d} ${new Date(y, m - 1, d).toLocaleDateString('it-IT', { weekday: 'long' })}: ${day.total > 0 ? fmt(day.total) : 'nessuna spesa'}`}
      >
        <span className={`${tier.dayClass} leading-none`}>{d}</span>
        <span className={`${tier.amountClass} leading-tight mt-0.5 truncate max-w-full`}>
          {miniAmount || '·'}
        </span>
      </button>
    )
  }

  const selectedDayData = selectedDay ? dailyData[selectedDay - 1] : null
  const selectedDayLabel = selectedDay
    ? new Date(y, m - 1, selectedDay).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })
    : ''

  return (
    <>
      <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-1">
          <h3 className="text-sm font-extrabold text-[var(--text-primary)] flex items-center gap-2">
            <span>📅</span> Heatmap del mese
          </h3>
          <InfoIcon
            onClick={() => onInfo({
              title: 'Heatmap del mese',
              intro: 'Una griglia del mese in cui ogni giorno è colorato in base a quanto hai speso.',
              sections: [
                {
                  icon: '👀',
                  title: 'Cosa stai guardando',
                  body: 'Ogni cella mostra il numero del giorno più grande e, subito sotto, l\'importo speso. Le 6 gradazioni di colore e lo spessore del testo aumentano al crescere della spesa relativa rispetto al giorno più caro del mese.'
                },
                {
                  icon: '🎯',
                  title: 'A cosa serve',
                  body: 'Vedere a colpo d\'occhio il "ritmo" del mese: spendi tanto nei weekend? Ci sono giorni "buchi" con spese anomale? Concentri tutto a inizio o fine mese?'
                },
                {
                  icon: '👆',
                  title: 'Come usarla',
                  body: 'Clicca su un giorno per vedere il dettaglio: totale speso e l\'elenco delle singole spese di quel giorno.'
                },
                {
                  icon: '💡',
                  title: 'Esempio',
                  body: 'Se noti che tutti i sabati hanno tonalità più scure e cifre più marcate, la spesa del weekend è una leva importante su cui agire.'
                }
              ]
            })}
            label="Informazioni sulla heatmap"
          />
        </div>
        <p className="text-[10px] text-[var(--text-secondary)] mb-3">
          Intensità della spesa giorno per giorno · clicca un giorno per il dettaglio delle spese
        </p>
        <div>
          <div className="grid grid-cols-7 gap-1 mb-1">
            {['L', 'M', 'M', 'G', 'V', 'S', 'D'].map((d, i) => (
              <div key={i} className="text-center text-[10px] sm:text-[11px] text-[var(--text-secondary)] font-semibold">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">{cells}</div>

          <div className="mt-3 px-3 py-2 rounded-xl bg-white/5 border border-[var(--border)]/60 flex items-center justify-between gap-2 text-xs">
            {selectedDayData ? (
              <>
                <span className="text-[var(--text-primary)] font-semibold capitalize truncate">
                  Giorno {selectedDay}
                </span>
                <span className={`font-black tabular-nums shrink-0 ${selectedDayData.total > 0 ? 'text-[var(--danger)]' : 'text-[var(--text-secondary)]'}`}>
                  {selectedDayData.total > 0 ? `-${fmt(selectedDayData.total)}` : 'Nessuna spesa'}
                </span>
              </>
            ) : (
              <>
                <span className="text-[var(--text-secondary)] truncate">
                  Totale spese del mese
                </span>
                <span className="font-black text-[var(--danger)] tabular-nums shrink-0">
                  -{fmt(monthTotal)}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center justify-end gap-1 mt-2 text-[9px] text-[var(--text-secondary)]">
            <span>Meno</span>
            {[0.17, 0.30, 0.46, 0.64, 0.82, 1].map((alpha, idx) => (
              <div
                key={idx}
                className="w-2.5 h-2.5 rounded-sm"
                style={{ backgroundColor: `rgba(196, 85, 77, ${alpha})` }}
              />
            ))}
            <span>Più</span>
          </div>
        </div>
      </div>

      {selectedDay && selectedDayData && createPortal(
        <div
          className="fixed inset-0 z-[65] bg-black/70 backdrop-blur-md flex items-end sm:items-center justify-center p-3 sm:p-4"
          onClick={() => setSelectedDay(null)}
        >
          <div
            className="
              w-full max-w-full sm:max-w-md
              bg-[var(--bg-secondary)] border border-[var(--border)]
              rounded-3xl shadow-2xl
              max-h-[80vh] max-h-[80dvh]
              flex flex-col overflow-hidden animate-zoom-in
            "
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col flex-1 min-h-0 p-4 sm:p-5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-5">
              <div className="flex justify-between items-start gap-3 mb-3 shrink-0">
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-bold text-[var(--text-primary)] capitalize">{selectedDayLabel}</h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {selectedDayData.items.length} {selectedDayData.items.length === 1 ? 'spesa' : 'spese'} · <span className="font-bold text-[var(--danger)] tabular-nums">-{fmt(selectedDayData.total)}</span>
                  </p>
                </div>
                <button
                  onClick={() => setSelectedDay(null)}
                  className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-2xl leading-none p-1 shrink-0"
                  aria-label="Chiudi"
                >
                  &times;
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain -mx-1 px-1">
                {selectedDayData.items.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <div className="text-4xl mb-2">🎉</div>
                    <p className="text-sm text-[var(--text-secondary)]">Nessuna spesa in questo giorno</p>
                    <p className="text-[10px] text-[var(--text-secondary)] opacity-70 mt-1">Un "no-spend day"!</p>
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--border)]">
                    {selectedDayData.items.map(t => (
                      <div key={t.id} className="py-2.5 flex items-center justify-between gap-3 min-w-0">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-[var(--text-primary)] truncate">{t.category}</p>
                          {t.note && <p className="text-[10px] text-[var(--text-secondary)] truncate">{t.note}</p>}
                        </div>
                        <span className="text-sm font-bold shrink-0 tabular-nums text-[var(--danger)]">
                          -{fmt(t.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                onClick={() => setSelectedDay(null)}
                className="w-full mt-3 px-4 py-2.5 rounded-full text-sm font-medium bg-[var(--accent)] text-[var(--bg-primary)] hover:bg-[var(--accent-hover)] transition-colors shrink-0"
              >
                Chiudi
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}

// ============================================================
// DISTRIBUZIONE IMPORTI
// ============================================================
function AmountDistribution({ distribution, fmt, onInfo }) {
  const totalCount = distribution.reduce((s, b) => s + b.count, 0)
  const maxCount = Math.max(...distribution.map(b => b.count), 1)
  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <h3 className="text-sm font-extrabold text-[var(--text-primary)]">📊 Distribuzione importi</h3>
        <InfoIcon
          onClick={() => onInfo({
            title: 'Distribuzione importi',
            intro: 'Quante transazioni hai fatto in ciascuna fascia di spesa: un istogramma delle "dimensioni" delle tue spese.',
            sections: [
              {
                icon: '👀',
                title: 'Cosa stai guardando',
                body: 'Ogni barra è una fascia (es. < 10€, 10-50€...). La lunghezza indica quante transazioni sono cadute in quella fascia. Il numero a destra è il totale speso nella fascia.'
              },
              {
                icon: '🎯',
                title: 'A cosa serve',
                body: 'Rivela il "peso delle micro-spese": spesso tante piccole transazioni (caffè, tabacco, snack) sommate superano una spesa grossa. Se hai molte transazioni nella fascia bassa ma il loro totale è alto, il problema non è "una spesa grossa" ma l\'accumulo quotidiano.'
              },
              {
                icon: '💡',
                title: 'Esempio',
                body: '40 transazioni sotto i 10€ = magari 200€ di "spiccioli". Una sola transazione sopra i 500€ = una spesa eccezionale. Sono due problemi diversi con due soluzioni diverse.'
              }
            ]
          })}
          label="Informazioni sulla distribuzione importi"
        />
      </div>
      <p className="text-xs text-[var(--text-secondary)] mb-3">Quante transazioni per fascia di spesa</p>
      {totalCount === 0 ? (
        <div className="py-6 text-center text-xs sm:text-sm text-[var(--text-secondary)]">Nessuna spesa nel periodo</div>
      ) : (
        <div className="space-y-3">
          {distribution.map(b => (
            <div key={b.label}>
              <div className="flex items-center justify-between gap-2 text-xs sm:text-sm mb-1.5">
                <span className="text-[var(--text-secondary)] font-semibold">{b.label}</span>
                <span className="text-[var(--text-primary)] font-bold tabular-nums">{b.count} mov. · {fmt(b.total)}</span>
              </div>
              <div className="w-full h-2.5 bg-white/5 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[var(--danger)] to-[var(--danger)]/50 rounded-full transition-all"
                  style={{ width: `${(b.count / maxCount) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ============================================================
// BUDGET VS ACTUAL
// ============================================================
function BudgetVsActual({ data, fmt, onInfo }) {
  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <h3 className="text-sm font-extrabold text-[var(--text-primary)]">🎯 Budget vs Actual</h3>
        <InfoIcon
          onClick={() => onInfo({
            title: 'Budget vs Actual',
            intro: 'Il termometro dei tuoi budget: quanto hai speso rispetto a quanto ti eri prefissato, per ogni categoria.',
            sections: [
              {
                icon: '👀',
                title: 'Cosa stai guardando',
                body: 'Ogni riga è una categoria con budget impostato. La barra colorata mostra la percentuale consumata: verde sotto l\'80%, giallo tra 80% e 100%, rosso oltre il 100% (sforato).'
              },
              {
                icon: '🎯',
                title: 'A cosa serve',
                body: 'Ti dice subito dove puoi ancora spendere e dove invece hai già "bruciato" il budget. È lo strumento operativo per il controllo mensile: se una categoria è al 90% e siamo al giorno 10, è il momento di rallentare.'
              },
              {
                icon: '💡',
                title: 'Esempio',
                body: '"Cibo: €250 / €300 (83%)" = puoi ancora spendere €50. "Svago: €180 / €150 (120%)" = hai sforato di €30, o rivedi il budget al rialzo o tagli le prossime uscite.'
              },
              {
                icon: '🧭',
                title: 'Se non vedi budget',
                body: 'Puoi impostare i budget dalla Dashboard, sezione "Budget mensile". Senza budget questa card resta vuota.'
              }
            ]
          })}
          label="Informazioni su budget vs actual"
        />
      </div>
      <p className="text-xs text-[var(--text-secondary)] mb-3">Confronto tra budget impostato e spesa effettiva</p>
      {!data?.length ? (
        <div className="py-6 text-center text-xs sm:text-sm text-[var(--text-secondary)]">
          Nessun budget impostato per questo mese.
          <br />
          <span className="text-xs opacity-75">Puoi aggiungerlo dalla Dashboard.</span>
        </div>
      ) : (
        <div className="space-y-3 max-h-[420px] overflow-y-auto overscroll-contain pr-1">
          {data.map(b => {
            const barColor = b.isOver ? 'bg-[var(--danger)]' : b.pct > 80 ? 'bg-[var(--warning)]' : 'bg-[var(--success)]'
            return (
              <div key={b.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs sm:text-sm gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: `${b.color}20` }}>
                      <span className="text-xs sm:text-sm">{b.emoji}</span>
                    </div>
                    <span className="text-[var(--text-primary)] font-bold truncate">{b.category}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                    <span className={`font-bold ${b.isOver ? 'text-[var(--danger)]' : 'text-[var(--text-primary)]'}`}>{fmt(b.spent)}</span>
                    <span className="text-xs text-[var(--text-secondary)]">/ {fmt(b.budget)}</span>
                  </div>
                </div>
                <div className="w-full h-2.5 bg-white/5 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${Math.min(b.pct, 100)}%` }} />
                </div>
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className={b.isOver ? 'text-[var(--danger)] font-bold' : 'text-[var(--text-secondary)]'}>
                    {b.pct.toFixed(0)}% {b.isOver && '· superato'}
                  </span>
                  <span className={`font-medium truncate ${b.remaining >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                    {b.remaining >= 0 ? `Rimangono ${fmt(b.remaining)}` : `Sforato di ${fmt(Math.abs(b.remaining))}`}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ============================================================
// TOP NOTES
// ============================================================
function TopNotes({ notes, fmt, onInfo }) {
  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <h3 className="text-sm font-extrabold text-[var(--text-primary)]">🏷️ Top note e merchant</h3>
        <InfoIcon
          onClick={() => onInfo({
            title: 'Top note e merchant',
            intro: 'Le descrizioni delle tue spese più usate, ordinate per importo totale speso.',
            sections: [
              {
                icon: '👀',
                title: 'Cosa stai guardando',
                body: 'Raggruppa le spese per la nota che hai scritto (es. "Esselunga", "Amazon", "Benzina"). Mostra le 10 voci più pesanti, con numero di transazioni e totale speso.'
              },
              {
                icon: '🎯',
                title: 'A cosa serve',
                body: 'Le categorie sono macro ("Cibo", "Shopping"). Le note sono il vero "dove vanno i soldi". Sapere che "Amazon" ti costa €150/mese è molto più azionabile che sapere che "Shopping" ti costa €200.'
              },
              {
                icon: '💡',
                title: 'Come leggerlo',
                body: 'Se una voce ricorrente domina la lista, è lì che puoi agire: disdire un abbonamento, cambiare supermercato, limitare gli acquisti impulsivi. La colonna "Nx" ti dice quante transazioni: 1 volta da €500 è diverso da 20 volte da €25.'
              },
              {
                icon: '✍️',
                title: 'Suggerimento',
                body: 'Per sfruttare questa card al meglio, scrivi note brevi e coerenti: sempre "Esselunga" (non "spesa" o "supermercato"). Più sei consistente, più i dati sono utili.'
              }
            ]
          })}
          label="Informazioni su top note e merchant"
        />
      </div>
      <p className="text-[10px] text-[var(--text-secondary)] mb-3">Dove sono andati i tuoi soldi (per descrizione)</p>
      {notes.length === 0 ? (
        <div className="py-6 text-center text-xs text-[var(--text-secondary)]">Nessuna transazione con nota nel periodo</div>
      ) : (
        <div className="divide-y divide-[var(--border)]">
          {notes.map((n, i) => (
            <div key={i} className="py-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className="text-[10px] text-[var(--text-secondary)] font-bold w-5 shrink-0">#{i + 1}</span>
                <span className="text-sm text-[var(--text-primary)] truncate capitalize">{n.note}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[10px] text-[var(--text-secondary)] tabular-nums">{n.count}x</span>
                <span className="text-sm font-bold text-[var(--danger)] tabular-nums">{fmt(n.total)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ============================================================
// TOP 5 TRANSAZIONI
// ============================================================
function TopSingleTransactions({ transactions, fmt, onInfo }) {
  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <h3 className="text-sm font-extrabold text-[var(--text-primary)]">💸 Top 5 spese singole</h3>
        <InfoIcon
          onClick={() => onInfo({
            title: 'Top 5 spese singole',
            intro: 'Le 5 transazioni di importo più alto del periodo.',
            sections: [
              {
                icon: '👀',
                title: 'Cosa stai guardando',
                body: 'L\'elenco delle spese più grandi del periodo, con la data. Non sono aggregate: sono singole transazioni.'
              },
              {
                icon: '🎯',
                title: 'A cosa serve',
                body: 'Individuare outlier e possibili errori: spesso il "buco" del mese è una singola spesa grande (una riparazione, un acquisto importante, ma anche un errore di digitazione con uno zero in più).'
              },
              {
                icon: '💡',
                title: 'Come leggerlo',
                body: 'Se la spesa più grande è "normale" per te (es. l\'affitto), è attesa. Se invece è una spesa anomala, chiediti se era necessaria. Se hai dubbi, controlla che non ci siano errori di importo: una "1000" al posto di "100" sposta il mese intero.'
              }
            ]
          })}
          label="Informazioni su top 5 spese"
        />
      </div>
      <p className="text-[10px] text-[var(--text-secondary)] mb-3">Le transazioni più grandi del periodo</p>
      {transactions.length === 0 ? (
        <div className="py-6 text-center text-xs text-[var(--text-secondary)]">Nessuna transazione</div>
      ) : (
        <div className="divide-y divide-[var(--border)]">
          {transactions.map((t, i) => (
            <div key={t.id} className="py-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className="text-[10px] text-[var(--text-secondary)] font-bold w-5 shrink-0">#{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-[var(--text-primary)] truncate">{t.note || t.category}</p>
                  <p className="text-[10px] text-[var(--text-secondary)]">
                    {new Date(`${t.date}T00:00:00`).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })}
                  </p>
                </div>
              </div>
              <span className="text-sm font-bold text-[var(--danger)] tabular-nums shrink-0">{fmt(t.amount)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ============================================================
// CONCENTRAZIONE
// ============================================================
function ConcentrationCard({ concentration, fmt, onInfo }) {
  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <h3 className="text-sm font-extrabold text-[var(--text-primary)]">🎯 Concentrazione spese</h3>
        <InfoIcon
          onClick={() => onInfo({
            title: 'Concentrazione spese',
            intro: 'Quanto sono concentrate le tue spese nelle prime 3 categorie rispetto al totale.',
            sections: [
              {
                icon: '👀',
                title: 'Cosa stai guardando',
                body: 'Il numero grande è la percentuale delle spese totali coperte dalle 3 categorie in cui spendi di più. Sotto, il numero di categorie attive nel periodo.'
              },
              {
                icon: '🎯',
                title: 'A cosa serve',
                body: 'Capire dove puoi agire per massima efficacia. Se poche categorie dominano il budget (es. 80%), rivederne una ha un impatto enorme. Se le spese sono distribuite su 15 categorie, nessuna singola azione farà la differenza: serve un approccio complessivo.'
              },
              {
                icon: '💡',
                title: 'Come leggerlo',
                body: 'Sopra il 70% = spese concentrate, hai leve chiare. Sotto il 50% = spese diversificate, è più difficile tagliare senza un piano organico.'
              }
            ]
          })}
          label="Informazioni su concentrazione spese"
        />
      </div>
      <p className="text-[10px] text-[var(--text-secondary)] mb-3">Quanto sono concentrate le tue spese</p>
      <div className="flex items-baseline gap-2 mb-2">
        <span className="text-3xl font-black text-[var(--accent)] tabular-nums">{concentration.top3Pct.toFixed(0)}%</span>
        <span className="text-xs text-[var(--text-secondary)]">nelle top 3 categorie</span>
      </div>
      <p className="text-[10px] text-[var(--text-secondary)] leading-relaxed">
        Hai <strong className="text-[var(--text-primary)]">{concentration.count} categorie</strong> attive.
        {concentration.top3Pct > 70
          ? ' Le tue spese sono molto concentrate: rivedere 3 categorie può fare la differenza.'
          : ' Le tue spese sono diversificate: buon segno di equilibrio.'}
      </p>
    </div>
  )
}

// ============================================================
// GIORNO DELLA SETTIMANA
// ============================================================
function SpendingByWeekday({ data, fmt, onInfo }) {
  const hasData = data.some(d => d.total > 0)
  const maxDay = hasData ? [...data].sort((a, b) => b.total - a.total)[0] : null
  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <h3 className="text-sm font-extrabold text-[var(--text-primary)]">📆 Spesa per giorno</h3>
        <InfoIcon
          onClick={() => onInfo({
            title: 'Spesa per giorno della settimana',
            intro: 'Quanto spendi mediamente in ciascun giorno della settimana (Lun-Dom), aggregato sugli ultimi 3 mesi.',
            sections: [
              {
                icon: '👀',
                title: 'Cosa stai guardando',
                body: 'Le barre mostrano la spesa totale per giorno della settimana. Il "giorno top" è quello in cui complessivamente hai speso di più.'
              },
              {
                icon: '🎯',
                title: 'A cosa serve',
                body: 'Riconoscere i pattern settimanali: spendi di più il venerdì sera? La domenica per il pranzo fuori? Sapere "il tuo giorno caro" ti permette di pianificare meglio.'
              },
              {
                icon: '💡',
                title: 'Come leggerlo',
                body: 'Se il weekend pesa per il 50% del totale settimanale, è lì che puoi agire. Se i giorni feriali sono più alti, probabilmente il problema è nelle spese quotidiane (pranzi fuori, caffè, commuting).'
              }
            ]
          })}
          label="Informazioni su spesa per giorno"
        />
      </div>
      <p className="text-[10px] text-[var(--text-secondary)] mb-3">
        Ultimi 3 mesi{maxDay && ` · giorno top: ${maxDay.day}`}
      </p>
      {hasData ? (
        <div className="w-full h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 5, right: 5, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.3} vertical={false} />
              <XAxis dataKey="day" tick={{ fill: 'var(--text-secondary)', fontSize: 11, fontWeight: 600 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (active && payload?.length) {
                    return (
                      <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl p-2 shadow-lg text-xs">
                        <p className="font-medium text-[var(--text-primary)]">{label}</p>
                        <p className="text-[var(--danger)]">{fmt(payload[0].value)}</p>
                      </div>
                    )
                  }
                  return null
                }}
              />
              <Bar dataKey="total" fill="var(--danger)" radius={[4,4,0,0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="h-[220px] flex items-center justify-center text-xs text-[var(--text-secondary)]">
          Nessuna spesa negli ultimi 3 mesi
        </div>
      )}
    </div>
  )
}

// ============================================================
// RICORRENTI VS UNA TANTUM
// ============================================================
function RecurringVsOneTime({ data, fmt, onInfo }) {
  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <h3 className="text-sm font-extrabold text-[var(--text-primary)]">🔁 Ricorrenti vs una tantum</h3>
        <InfoIcon
          onClick={() => onInfo({
            title: 'Ricorrenti vs una tantum',
            intro: 'Divide le tue spese del mese tra quelle "già impegnate" (ricorrenti) e quelle discrezionali.',
            sections: [
              {
                icon: '👀',
                title: 'Cosa stai guardando',
                body: '"Ricorrenti" sono le spese che riconosci come pattern stabili: stessa categoria, importo simile, nota simile, almeno 3 occorrenze negli ultimi 90 giorni. Tutto il resto è "una tantum".'
              },
              {
                icon: '🎯',
                title: 'A cosa serve',
                body: 'Capire il tuo vero margine di manovra. Se l\'80% delle spese è ricorrente, il budget è quasi tutto impegnato: per risparmiare devi disdire/rinegoziare abbonamenti. Se il 60% è una tantum, puoi agire direttamente sul comportamento quotidiano.'
              },
              {
                icon: '💡',
                title: 'Come leggerlo',
                body: 'La barra colorata (accent) è la parte ricorrente. Più è lunga, meno flessibilità hai. È complementare alla regola 50/30/20: entrambe parlano di "quanto è già impegnato" ma da angolazioni diverse.'
              }
            ]
          })}
          label="Informazioni su ricorrenti vs una tantum"
        />
      </div>
      <p className="text-[10px] text-[var(--text-secondary)] mb-3">
        Quanto del mese è "già impegnato" vs discrezionale
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-xs text-[var(--text-secondary)] font-medium">Ricorrenti</span>
            <span className="text-sm font-black text-[var(--accent)] tabular-nums">{fmt(data.recurring)}</span>
          </div>
          <div className="w-full h-3 bg-white/5 rounded-full overflow-hidden">
            <div className="h-full bg-[var(--accent)] rounded-full transition-all" style={{ width: `${data.recurringPct}%` }} />
          </div>
          <p className="text-[10px] text-[var(--text-secondary)] mt-1">{data.recurringPct.toFixed(0)}% delle spese</p>
        </div>
        <div>
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-xs text-[var(--text-secondary)] font-medium">Una tantum</span>
            <span className="text-sm font-black text-[var(--text-secondary)] tabular-nums">{fmt(data.oneTime)}</span>
          </div>
          <div className="w-full h-3 bg-white/5 rounded-full overflow-hidden">
            <div className="h-full bg-[var(--text-secondary)]/50 rounded-full transition-all" style={{ width: `${100 - data.recurringPct}%` }} />
          </div>
          <p className="text-[10px] text-[var(--text-secondary)] mt-1">{(100 - data.recurringPct).toFixed(0)}% delle spese</p>
        </div>
      </div>
      <p className="text-[10px] text-[var(--text-secondary)] mt-3 leading-relaxed">
        {data.recurringPct > 50
          ? '💡 Oltre metà delle spese è "ricorrente": il tuo margine di manovra è sulla parte rimanente.'
          : '💡 Le spese sono per lo più discrezionali: puoi agire direttamente su queste per risparmiare.'}
      </p>
    </div>
  )
}

// ============================================================
// REGOLA 50/30/20
// ============================================================
function Rule503020({ data, onInfo }) {
  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <h3 className="text-sm font-extrabold text-[var(--text-primary)]">📐 Regola 50/30/20</h3>
        <InfoIcon
          onClick={() => onInfo({
            title: 'Regola 50/30/20',
            intro: 'Un modello classico di ripartizione delle entrate: 50% bisogni, 30% desideri, 20% risparmio.',
            sections: [
              {
                icon: '👀',
                title: 'Cosa stai guardando',
                body: 'Le tue spese del mese classificate in Bisogni (casa, cibo, trasporti, salute...), Desideri (svago, ristoranti, shopping...) e Risparmio (entrate non spese). Il target è la linea verticale su ogni barra.'
              },
              {
                icon: '🎯',
                title: 'A cosa serve',
                body: 'Avere un riferimento esterno: non tutti devono stare esattamente al 50/30/20, ma serve come cartina di tornasole. Se sei al 70% sui bisogni, la tua vita è sbilanciata e c\'è poco spazio per risparmio.'
              },
              {
                icon: '💡',
                title: 'Come leggerlo',
                body: 'Lo scostamento mostrato (+X/-X) ti dice quanto sei lontano dal target. Sei in linea se lo scostamento è entro ±5%. Il numero verde indica che in quella fascia sei "virtuoso".'
              },
              {
                icon: '⚠️',
                title: 'Attenzione',
                body: 'La classificazione è automatica basata sul nome della categoria. Categorie custom con nomi insoliti potrebbero finire in "other" e non essere conteggiate. Controlla che i nomi delle tue categorie contengano parole riconoscibili.'
              }
            ]
          })}
          label="Informazioni sulla regola 50/30/20"
        />
      </div>
      <p className="text-xs text-[var(--text-secondary)] mb-3">
        Bisogni (50%) · Desideri (30%) · Risparmio (20%)
      </p>
      <div className="space-y-3">
        {[
          { label: 'Bisogni', pct: data.needs, target: 50, color: 'var(--accent)' },
          { label: 'Desideri', pct: data.wants, target: 30, color: 'var(--warning)' },
          { label: 'Risparmio', pct: Math.max(0, data.savings), target: 20, color: 'var(--success)' }
        ].map(row => {
          const diff = row.pct - row.target
          return (
            <div key={row.label}>
              <div className="flex items-center justify-between gap-2 text-xs sm:text-sm mb-1.5">
                <span className="text-[var(--text-secondary)] font-semibold">
                  {row.label} <span className="opacity-60 font-normal">(target {row.target}%)</span>
                </span>
                <span className="font-bold tabular-nums" style={{ color: row.color }}>
                  {row.pct.toFixed(1)}%
                  <span className={`ml-1.5 text-[11px] sm:text-xs ${Math.abs(diff) < 5 ? 'text-[var(--success)]' : 'text-[var(--text-secondary)]'}`}>
                    ({diff > 0 ? '+' : ''}{diff.toFixed(0)}%)
                  </span>
                </span>
              </div>
              <div className="w-full h-2.5 bg-white/5 rounded-full overflow-hidden relative">
                <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(row.pct, 100)}%`, backgroundColor: row.color }} />
                <div className="absolute top-0 h-full w-0.5 bg-[var(--text-primary)]/60" style={{ left: `${row.target}%` }} title={`Target ${row.target}%`} />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ============================================================
// COMPONENTE PRINCIPALE
// ============================================================
export default function AnalyticsPage() {
  const navigate = useNavigate()
  const { transactions, filteredTransactions, monthFilter, setMonthFilter } = useTransactions()
  const { categories } = useCategories()
  const { isPrivacyEnabled } = usePrivacy()
  const { getMonthBudgets } = useBudgets()
  const { patterns } = useTransactionPatterns()
  const fmt = isPrivacyEnabled ? maskCurrency : formatCurrency

  const [activeTab, setActiveTab] = useState('overview')
  const [categoryHistoryCategory, setCategoryHistoryCategory] = useState(null)
  const [historyTab, setHistoryTab] = useState('transactions')
  const [showCategoryInfo, setShowCategoryInfo] = useState(false)
  const [infoModal, setInfoModal] = useState(null)

  const openInfo = useCallback((info) => setInfoModal(info), [])

  const referenceMonth = useMemo(() => {
    if (monthFilter !== 'all') return monthFilter
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  }, [monthFilter])

  const isAllTimeMode = monthFilter === 'all'

  const referenceMonthTransactions = useMemo(
    () => transactions.filter(t => t.date && t.date.startsWith(referenceMonth)),
    [transactions, referenceMonth]
  )

  const stats = useMemo(() => {
    const totalIncome = filteredTransactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0)
    const totalExpense = filteredTransactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0)

    let balance = 0
    if (monthFilter === 'all') {
      balance = transactions.reduce((s, t) => s + (t.type === 'income' ? Number(t.amount || 0) : -Number(t.amount || 0)), 0)
    } else {
      const [year, month] = monthFilter.split('-').map(Number)
      const lastDay = new Date(year, month, 0).getDate()
      const targetDate = `${monthFilter}-${String(lastDay).padStart(2, '0')}`
      balance = transactions.filter(t => t.date <= targetDate).reduce((s, t) => s + (t.type === 'income' ? Number(t.amount || 0) : -Number(t.amount || 0)), 0)
    }

    const count = filteredTransactions.length
    const savingsRate = totalIncome > 0 ? (((totalIncome - totalExpense) / totalIncome) * 100) : 0

    let daysPassed = 1
    if (monthFilter === 'all') {
      const validDates = transactions.map(t => t.date).filter(Boolean).sort()
      if (validDates.length > 0) {
        const oldest = new Date(`${validDates[0]}T00:00:00`)
        daysPassed = Math.max(1, Math.floor((new Date() - oldest) / (1000 * 60 * 60 * 24)) + 1)
      }
    } else {
      const [year, month] = monthFilter.split('-').map(Number)
      const now = new Date()
      const isCurrentMonth = now.getFullYear() === year && (now.getMonth() + 1) === month
      daysPassed = isCurrentMonth ? now.getDate() : new Date(year, month, 0).getDate()
    }
    const dailyAverage = daysPassed > 0 ? totalExpense / daysPassed : 0

    return { totalIncome, totalExpense, balance, count, savingsRate, dailyAverage }
  }, [filteredTransactions, transactions, monthFilter])

  const momComparison = useMemo(() => {
    if (monthFilter === 'all' || !transactions?.length) return null
    const [year, month] = monthFilter.split('-').map(Number)
    const prevDate = new Date(year, month - 2, 1)
    const prevKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`
    const prevExpense = transactions.filter(t => t.date?.startsWith(prevKey) && t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0)
    if (prevExpense === 0) return null
    const diff = stats.totalExpense - prevExpense
    return { diff, percentage: (diff / prevExpense) * 100, isHigher: diff > 0, prevExpense }
  }, [transactions, monthFilter, stats.totalExpense])

  const yoyComparison = useMemo(() => {
    if (monthFilter === 'all') return null
    const [year, month] = monthFilter.split('-').map(Number)
    const prevKey = `${year - 1}-${String(month).padStart(2, '0')}`
    const prevExpense = transactions.filter(t => t.date?.startsWith(prevKey) && t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0)
    if (prevExpense === 0) return null
    const diff = stats.totalExpense - prevExpense
    return { diff, percentage: (diff / prevExpense) * 100, isHigher: diff > 0, prevExpense, prevKey }
  }, [transactions, monthFilter, stats.totalExpense])

  const monthlyTrend = useMemo(() => {
    if (!transactions?.length) return []
    const now = new Date()
    const monthsMap = new Map()
    const monthsOrder = []
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const label = d.toLocaleDateString('it-IT', { month: 'short' }).toUpperCase()
      monthsOrder.push(key)
      monthsMap.set(key, { month: label, income: 0, expense: 0, monthlyNet: 0 })
    }
    transactions.forEach(t => {
      if (!t.date) return
      const key = t.date.substring(0, 7)
      if (monthsMap.has(key)) {
        const item = monthsMap.get(key)
        const amt = Number(t.amount || 0)
        if (t.type === 'income') item.income += amt
        else if (t.type === 'expense') item.expense += amt
      }
    })
    let runningBalance = 0
    return monthsOrder.map(key => {
      const item = monthsMap.get(key)
      const monthlyNet = item.income - item.expense
      runningBalance += monthlyNet
      return { month: item.month, income: item.income, expense: item.expense, monthlyNet, balance: runningBalance }
    })
  }, [transactions])

  const monthlyTrendWithMA = useMemo(() => {
    return monthlyTrend.map((item, i) => {
      if (i < 2) return { ...item, movingAvgExpense: null }
      const avg = (monthlyTrend[i].expense + monthlyTrend[i - 1].expense + monthlyTrend[i - 2].expense) / 3
      return { ...item, movingAvgExpense: avg }
    })
  }, [monthlyTrend])

  const savingsRateData = useMemo(() => {
    return monthlyTrend.map(item => ({
      month: item.month,
      savingsRate: item.income > 0 ? Math.max(0, (item.monthlyNet / item.income) * 100) : 0,
      balance: item.balance
    }))
  }, [monthlyTrend])

  const categoryData = useMemo(() => {
    if (!categories) return []
    const expenseCats = (categories.expense || []).map(cat => ({
      type: 'expense',
      name: cat.name,
      emoji: cat.emoji || '📌',
      color: cat.color || '#64748B',
      expense: filteredTransactions.filter(t => t.type === 'expense' && t.category === cat.name).reduce((s, t) => s + Number(t.amount || 0), 0),
      income: 0,
      count: filteredTransactions.filter(t => t.type === 'expense' && t.category === cat.name).length,
    }))
    const incomeCats = (categories.income || []).map(cat => ({
      type: 'income',
      name: cat.name,
      emoji: cat.emoji || '💰',
      color: cat.color || '#10B981',
      expense: 0,
      income: filteredTransactions.filter(t => t.type === 'income' && t.category === cat.name).reduce((s, t) => s + Number(t.amount || 0), 0),
      count: filteredTransactions.filter(t => t.type === 'income' && t.category === cat.name).length,
    }))
    return [...expenseCats, ...incomeCats].filter(c => c.expense > 0 || c.income > 0).sort((a, b) => (b.expense + b.income) - (a.expense + a.income))
  }, [filteredTransactions, categories])

  const categoryComparison = useMemo(() => {
    if (monthFilter === 'all') return []
    const [year, month] = monthFilter.split('-').map(Number)
    const prevDate = new Date(year, month - 2, 1)
    const prevKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`

    const currentExpenses = filteredTransactions.filter(t => t.type === 'expense').reduce((acc, t) => { acc[t.category] = (acc[t.category] || 0) + Number(t.amount || 0); return acc }, {})
    const prevExpenses = transactions.filter(t => t.type === 'expense' && t.date?.startsWith(prevKey)).reduce((acc, t) => { acc[t.category] = (acc[t.category] || 0) + Number(t.amount || 0); return acc }, {})

    const allCategories = new Set([...Object.keys(currentExpenses), ...Object.keys(prevExpenses)])
    const result = []
    allCategories.forEach(cat => {
      const current = currentExpenses[cat] || 0
      const previous = prevExpenses[cat] || 0
      const diff = current - previous
      const percentage = previous !== 0 ? (diff / previous) * 100 : (current > 0 ? 100 : 0)
      const catInfo = categories.expense?.find(c => c.name === cat) || categories.income?.find(c => c.name === cat)
      result.push({ name: cat, emoji: catInfo?.emoji || '📌', color: catInfo?.color || '#64748B', current, previous, diff, percentage, isHigher: diff > 0, hasData: current > 0 || previous > 0 })
    })
    return result.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))
  }, [filteredTransactions, transactions, monthFilter, categories])

  const pieData = useMemo(() => {
    if (!categories?.expense) return []
    return categories.expense.map(cat => ({
      name: cat.name,
      value: filteredTransactions.filter(t => t.type === 'expense' && t.category === cat.name).reduce((s, t) => s + Number(t.amount || 0), 0),
      color: cat.color || '#64748B',
      emoji: cat.emoji || '📌'
    })).filter(c => c.value > 0).sort((a, b) => b.value - a.value)
  }, [filteredTransactions, categories])

  const topCategory = pieData.length > 0 ? pieData[0] : null

  const spendingByWeekday = useMemo(() => {
    const now = new Date()
    const cutoff = new Date(now.getFullYear(), now.getMonth() - 2, 1)
    const cutoffStr = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-01`
    const totals = [0, 0, 0, 0, 0, 0, 0]
    transactions.filter(t => t.type === 'expense' && t.date >= cutoffStr).forEach(t => {
      totals[new Date(`${t.date}T00:00:00`).getDay()] += Number(t.amount || 0)
    })
    return [...totals.slice(1), totals[0]].map((total, i) => ({ day: ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'][i], total }))
  }, [transactions])

  const noSpendDays = useMemo(() => {
    const [y, m] = referenceMonth.split('-').map(Number)
    const now = new Date()
    const isCurrentMonth = now.getFullYear() === y && (now.getMonth() + 1) === m
    const daysToCheck = isCurrentMonth ? now.getDate() : new Date(y, m, 0).getDate()
    const daysWithExpense = new Set()
    referenceMonthTransactions.filter(t => t.type === 'expense').forEach(t => daysWithExpense.add(parseInt(t.date.split('-')[2])))
    return { noSpend: daysToCheck - daysWithExpense.size, total: daysToCheck }
  }, [referenceMonth, referenceMonthTransactions])

  const spendingVelocity = useMemo(() => {
    const totalExpense = referenceMonthTransactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0)
    if (totalExpense === 0) return null
    const sorted = referenceMonthTransactions.filter(t => t.type === 'expense').sort((a, b) => a.date.localeCompare(b.date))
    let cumulative = 0, day50 = null, day80 = null
    for (const t of sorted) {
      cumulative += Number(t.amount || 0)
      const day = parseInt(t.date.split('-')[2])
      if (!day50 && cumulative >= totalExpense * 0.5) day50 = day
      if (!day80 && cumulative >= totalExpense * 0.8) day80 = day
    }
    return { day50, day80, totalExpense }
  }, [referenceMonthTransactions])

  const topNotes = useMemo(() => {
    const map = {}
    filteredTransactions.filter(t => t.type === 'expense' && t.note && t.note.trim()).forEach(t => {
      const key = t.note.trim().toLowerCase()
      if (!map[key]) map[key] = { note: t.note.trim(), total: 0, count: 0 }
      map[key].total += Number(t.amount || 0)
      map[key].count += 1
    })
    return Object.values(map).sort((a, b) => b.total - a.total).slice(0, 10)
  }, [filteredTransactions])

  const amountDistribution = useMemo(() => {
    const buckets = [
      { label: '< 10€', min: 0, max: 10, count: 0, total: 0 },
      { label: '10-50€', min: 10, max: 50, count: 0, total: 0 },
      { label: '50-100€', min: 50, max: 100, count: 0, total: 0 },
      { label: '100-200€', min: 100, max: 200, count: 0, total: 0 },
      { label: '200-500€', min: 200, max: 500, count: 0, total: 0 },
      { label: '> 500€', min: 500, max: Infinity, count: 0, total: 0 }
    ]
    filteredTransactions.filter(t => t.type === 'expense').forEach(t => {
      const amt = Number(t.amount || 0)
      const b = buckets.find(b => amt >= b.min && amt < b.max)
      if (b) { b.count++; b.total += amt }
    })
    return buckets
  }, [filteredTransactions])

  const topSingleTransactions = useMemo(
    () => [...filteredTransactions].filter(t => t.type === 'expense').sort((a, b) => Number(b.amount) - Number(a.amount)).slice(0, 5),
    [filteredTransactions]
  )

  const concentration = useMemo(() => {
    const catTotals = {}
    filteredTransactions.filter(t => t.type === 'expense').forEach(t => {
      catTotals[t.category] = (catTotals[t.category] || 0) + Number(t.amount || 0)
    })
    const sorted = Object.values(catTotals).sort((a, b) => b - a)
    const total = sorted.reduce((s, v) => s + v, 0)
    if (total === 0) return null
    const top3 = sorted.slice(0, 3).reduce((s, v) => s + v, 0)
    return { top3Pct: (top3 / total) * 100, count: sorted.length }
  }, [filteredTransactions])

  const budgetVsActual = useMemo(() => {
    const monthBudgets = getMonthBudgets(referenceMonth)
    if (Object.keys(monthBudgets).length === 0) return []
    return Object.entries(monthBudgets).map(([category, budget]) => {
      const spent = referenceMonthTransactions.filter(t => t.type === 'expense' && t.category === category).reduce((s, t) => s + Number(t.amount || 0), 0)
      const pct = budget > 0 ? (spent / budget) * 100 : 0
      const catInfo = categories.expense?.find(c => c.name === category)
      return { category, budget, spent, remaining: budget - spent, pct, isOver: spent > budget, emoji: catInfo?.emoji || '📌', color: catInfo?.color || '#64748B' }
    }).sort((a, b) => b.pct - a.pct)
  }, [referenceMonth, referenceMonthTransactions, categories, getMonthBudgets])

  const recurringVsOneTime = useMemo(() => {
    if (!patterns || !referenceMonthTransactions.length) return null
    let recurring = 0, oneTime = 0
    referenceMonthTransactions.filter(t => t.type === 'expense').forEach(t => {
      const match = patterns.find(p => p.type === 'expense' && p.category === t.category && Math.abs(Number(p.amount) - Number(t.amount)) < 0.01 && (p.note || '') === (t.note || ''))
      if (match) recurring += Number(t.amount || 0)
      else oneTime += Number(t.amount || 0)
    })
    const total = recurring + oneTime
    return total > 0 ? { recurring, oneTime, total, recurringPct: (recurring / total) * 100 } : null
  }, [patterns, referenceMonthTransactions])

  const rule503020 = useMemo(() => {
    const income = referenceMonthTransactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0)
    const expense = referenceMonthTransactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0)
    if (income === 0) return null
    const NEEDS = ['casa', 'cibo', 'trasporti', 'salute', 'bollette', 'spesa', 'supermercato', 'affitto', 'mutuo', 'utenze', 'alimentari']
    const WANTS = ['intrattenimento', 'ristoranti', 'shopping', 'viaggi', 'svago', 'hobby', 'regali', 'bar', 'caffè', 'tempo libero']
    let needs = 0, wants = 0, other = 0
    referenceMonthTransactions.filter(t => t.type === 'expense').forEach(t => {
      const cat = (t.category || '').toLowerCase()
      const amt = Number(t.amount || 0)
      if (NEEDS.some(n => cat.includes(n))) needs += amt
      else if (WANTS.some(w => cat.includes(w))) wants += amt
      else other += amt
    })
    const savings = income - expense
    return { needs: (needs / income) * 100, wants: (wants / income) * 100, savings: (savings / income) * 100, other: (other / income) * 100, income }
  }, [referenceMonthTransactions])

  const avgDailyBalance = useMemo(() => {
    const [y, m] = referenceMonth.split('-').map(Number)
    const now = new Date()
    const isCurrentMonth = now.getFullYear() === y && (now.getMonth() + 1) === m
    const daysInMonth = isCurrentMonth ? now.getDate() : new Date(y, m, 0).getDate()
    if (daysInMonth === 0) return null
    let balance = 0
    transactions.filter(t => t.date < `${referenceMonth}-01`).forEach(t => {
      balance += t.type === 'income' ? Number(t.amount || 0) : -Number(t.amount || 0)
    })
    const dailyBalances = []
    for (let d = 1; d <= daysInMonth; d++) {
      const dayStr = `${referenceMonth}-${String(d).padStart(2, '0')}`
      transactions.filter(t => t.date === dayStr).forEach(t => {
        balance += t.type === 'income' ? Number(t.amount || 0) : -Number(t.amount || 0)
      })
      dailyBalances.push(balance)
    }
    const avg = dailyBalances.reduce((s, v) => s + v, 0) / dailyBalances.length
    return { avg, final: balance, min: Math.min(...dailyBalances), max: Math.max(...dailyBalances) }
  }, [referenceMonth, transactions])

  const insights = useMemo(() => {
    const result = []
    if (momComparison && Math.abs(momComparison.percentage) > 10) {
      result.push({ icon: momComparison.isHigher ? '📈' : '📉', type: momComparison.isHigher ? 'warning' : 'success', text: momComparison.isHigher ? `Le spese sono aumentate del ${Math.abs(momComparison.percentage).toFixed(1)}% rispetto al mese scorso` : `Ottimo! Hai speso il ${Math.abs(momComparison.percentage).toFixed(1)}% in meno del mese scorso` })
    }
    if (topCategory && stats.totalExpense > 0) {
      const pct = (topCategory.value / stats.totalExpense) * 100
      if (pct > 40) result.push({ icon: '🎯', type: 'info', text: `"${topCategory.name}" copre il ${pct.toFixed(1)}% delle tue spese totali` })
    }
    const anomalies = categoryComparison.filter(c => c.previous > 0 && Math.abs(c.percentage) > 30 && c.current > 20)
    if (anomalies.length > 0) {
      const worst = anomalies[0]
      result.push({ icon: '⚠️', type: 'warning', text: `"${worst.name}" è ${worst.isHigher ? 'cresciuta' : 'calata'} del ${Math.abs(worst.percentage).toFixed(1)}% rispetto al mese scorso` })
    }
    if (noSpendDays.noSpend > 0) {
      result.push({ icon: '🎯', type: 'success', text: `${noSpendDays.noSpend} ${noSpendDays.noSpend === 1 ? 'giorno' : 'giorni'} senza spese nel mese di riferimento` })
    }
    const overBudget = budgetVsActual.filter(b => b.isOver)
    if (overBudget.length > 0) result.push({ icon: '🚨', type: 'danger', text: `${overBudget.length} ${overBudget.length === 1 ? 'categoria supera' : 'categorie superano'} il budget` })
    else if (budgetVsActual.length > 0) result.push({ icon: '✅', type: 'success', text: 'Tutte le categorie rispettano il budget' })
    return result.slice(0, 4)
  }, [momComparison, topCategory, stats.totalExpense, categoryComparison, noSpendDays, budgetVsActual])

  const categoryHistory = useMemo(() => {
    if (!categoryHistoryCategory) return null
    const { name, type } = categoryHistoryCategory
    const now = new Date()
    const history = []
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const label = d.toLocaleDateString('it-IT', { month: 'short', year: 'numeric' })
      const total = transactions.filter(t => t.date.startsWith(key) && t.category === name && t.type === type).reduce((s, t) => s + Number(t.amount || 0), 0)
      history.push({ month: label, value: total })
    }
    return history
  }, [categoryHistoryCategory, transactions])

  const categoryTransactions = useMemo(() => {
    if (!categoryHistoryCategory) return []
    const { name, type } = categoryHistoryCategory
    let scoped = transactions
    if (monthFilter === 'all') {
      const now = new Date()
      const cutoff = new Date(now.getFullYear(), now.getMonth() - 11, 1)
      const cutoffStr = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}`
      scoped = transactions.filter(t => t.date.substring(0, 7) >= cutoffStr)
    } else {
      scoped = transactions.filter(t => t.date.startsWith(monthFilter))
    }
    return scoped.filter(t => t.category === name && t.type === type).sort((a, b) => {
      const cmp = (b.date || '').localeCompare(a.date || '')
      if (cmp !== 0) return cmp
      return (b.created_at || '').localeCompare(a.created_at || '')
    })
  }, [categoryHistoryCategory, transactions, monthFilter])

  const groupedCategoryTransactions = useMemo(() => {
    const groups = {}
    categoryTransactions.forEach(t => {
      const key = (t.date || '').substring(0, 7)
      if (!groups[key]) groups[key] = []
      groups[key].push(t)
    })
    return Object.entries(groups).sort(([a], [b]) => b.localeCompare(a)).map(([month, items]) => ({ month, items }))
  }, [categoryTransactions])

  const categoryTransactionsTotal = useMemo(() => categoryTransactions.reduce((s, t) => s + Number(t.amount || 0), 0), [categoryTransactions])

  const categoryPeriodLabel = useMemo(() => {
    if (monthFilter === 'all') return 'Ultimi 12 mesi'
    const [y, m] = monthFilter.split('-').map(Number)
    return new Date(y, m - 1, 1).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })
  }, [monthFilter])

  const handlePieClick = useCallback((data) => {
    const catName = data?.name || data?.payload?.name
    if (!catName) return
    const cat = categoryData.find(c => c.name === catName && c.type === 'expense')
    if (cat) {
      setCategoryHistoryCategory({ name: cat.name, type: cat.type, emoji: cat.emoji, color: cat.color })
      setHistoryTab('transactions')
    } else {
      setActiveTab('categories')
    }
  }, [categoryData])

  const handleHistoryClick = (cat) => {
    setCategoryHistoryCategory({ name: cat.name, type: cat.type, emoji: cat.emoji, color: cat.color })
    setHistoryTab('transactions')
  }

  const isPositiveBalance = stats.balance >= 0
  const referenceMonthLabel = useMemo(() => {
    const [y, m] = referenceMonth.split('-').map(Number)
    return new Date(y, m - 1, 1).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })
  }, [referenceMonth])

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="space-y-5 sm:space-y-6 pb-28 md:pb-12 max-w-7xl mx-auto w-full px-3 sm:px-4">

      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/')}
            className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5 rounded-xl transition-all active:scale-95 shrink-0"
            aria-label="Torna alla Dashboard"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
          </button>
          <div>
            <h1 className="text-lg sm:text-2xl font-black text-[var(--text-primary)] tracking-tight">📊 Analisi Dettagliata</h1>
            <p className="text-[10px] sm:text-xs text-[var(--text-secondary)] font-medium">Panoramica completa della tua salute finanziaria</p>
          </div>
        </div>
        <div className="w-full sm:w-auto sm:max-w-xs shrink-0">
          <MonthSelector value={monthFilter} onChange={(m) => setMonthFilter(m)} />
        </div>
      </div>

      {/* INSIGHTS */}
      <InsightsList insights={insights} onInfo={openInfo} />

      {/* KPI */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        <KpiCard icon="💰" label="Entrate" value={`+${fmt(stats.totalIncome)}`} color="text-[var(--success)]" />
        <KpiCard icon="💸" label="Uscite" value={`-${fmt(stats.totalExpense)}`} color="text-[var(--danger)]" subtext={momComparison ? `${momComparison.isHigher ? '▲' : '▼'} ${Math.abs(momComparison.percentage).toFixed(1)}% vs mese scorso` : undefined} />
        <KpiCard icon="⚖️" label="Saldo" value={`${isPositiveBalance ? '+' : ''}${fmt(stats.balance)}`} color={isPositiveBalance ? 'text-[var(--success)]' : 'text-[var(--danger)]'} subtext={`${stats.savingsRate.toFixed(1)}% di risparmio`} />
        <KpiCard icon="📋" label="Transazioni" value={stats.count} color="text-[var(--text-primary)]" subtext={`Media ${fmt(stats.dailyAverage)}/giorno`} />
      </div>

      {/* MINI STATS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
        <MiniStat icon="🎯" label="No-spend days" value={`${noSpendDays.noSpend} / ${noSpendDays.total}`} subtext="Giorni senza spese nel mese" color="text-[var(--success)]" onInfo={() => openInfo({
          title: 'No-spend days',
          intro: 'Quanti giorni del mese sono passati senza che tu abbia registrato alcuna spesa.',
          sections: [
            { icon: '👀', title: 'Cosa stai guardando', body: 'Il primo numero sono i giorni senza spese, il secondo i giorni totali trascorsi (o l\'intero mese se passato). "15/30" significa che metà del mese non hai speso nulla.' },
            { icon: '🎯', title: 'A cosa serve', body: 'È una metrica di controllo comportamentale, non di importo. Ti dice se stai riuscendo a "saltare" giorni di spesa anche piccola: un buon segno di disciplina, indipendente dagli importi.' },
            { icon: '💡', title: 'Come leggerlo', body: 'Più è alto, meglio è. Se hai 0/30 giorni no-spend, tendi a spendere qualcosa ogni giorno: probabilmente piccole spese quotidiane che sommate pesano.' }
          ]
        })} />
        <MiniStat icon="⚡" label="Velocità spesa" value={spendingVelocity?.day50 ? `50% al g. ${spendingVelocity.day50}` : '—'} subtext={spendingVelocity?.day80 ? `80% al g. ${spendingVelocity.day80}` : 'Dati insufficienti'} color="text-[var(--warning)]" onInfo={() => openInfo({
          title: 'Velocità di spesa',
          intro: 'In che giorno del mese hai "bruciato" metà e l\'80% del budget speso.',
          sections: [
            { icon: '👀', title: 'Cosa stai guardando', body: '"50% al g. 12" = al giorno 12 avevi già speso metà del totale del mese. "80% al g. 25" = all\'80% del totale ci sei arrivato al giorno 25.' },
            { icon: '🎯', title: 'A cosa serve', body: 'Capire la "curva di spesa": distribuisci uniforme o concentri tutto a inizio mese? Se spendi il 50% nei primi 10 giorni, resti con pochi margini per il resto. Se il 50% arriva dopo il 20, stai gestendo con più calma.' },
            { icon: '💡', title: 'Come leggerlo', body: 'Idealmente il 50% dovrebbe arrivare intorno a metà mese. Un 80% che arriva al giorno 20 è normale; al giorno 10 è un segnale di allarme.' }
          ]
        })} />
        <MiniStat icon="💳" label="Saldo medio" value={avgDailyBalance ? fmt(avgDailyBalance.avg) : '—'} subtext={avgDailyBalance ? `Min ${fmt(avgDailyBalance.min)} · Max ${fmt(avgDailyBalance.max)}` : 'Nessun dato'} color={avgDailyBalance && avgDailyBalance.avg >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'} onInfo={() => openInfo({
          title: 'Saldo medio giornaliero',
          intro: 'Quanto è stato mediamente il tuo saldo cumulativo in ciascun giorno del mese.',
          sections: [
            { icon: '👀', title: 'Cosa stai guardando', body: 'La media dei saldi giornalieri del mese. Sotto, il minimo e il massimo raggiunti: se il minimo è negativo, sei passato "in rosso" in qualche giorno, anche se il saldo finale è positivo.' },
            { icon: '🎯', title: 'A cosa serve', body: 'Misura la "tensione di cassa": un conto può chiudere il mese positivo ma essere stato a zero per 15 giorni. Questo indicatore ti dice se hai respirato o se hai vissuto al limite.' },
            { icon: '💡', title: 'Come leggerlo', body: 'Saldo medio positivo e minimo positivo = buona gestione. Saldo medio positivo ma minimo negativo = stai stressando la cassa: conviene anticipare alcune entrate o posticipare uscite.' }
          ]
        })} />
      </div>

      {/* TABS — 2x2 su mobile, inline su desktop */}
      <div className="border-b border-[var(--border)] pb-3 pt-1">
        <div
          role="tablist"
          aria-label="Sezioni analisi"
          className="grid grid-cols-2 sm:inline-flex gap-1 bg-[var(--bg-secondary)] p-1 rounded-2xl border border-[var(--border)] w-full sm:w-auto"
        >
          {[
            { id: 'overview', label: 'Panoramica', icon: '📈' },
            { id: 'categories', label: 'Categorie', icon: '📊' },
            { id: 'habits', label: 'Abitudini', icon: '🧠', title: 'Abitudini e pattern' },
            { id: 'trend', label: 'Trend', icon: '📉', title: 'Trend 12 Mesi' }
          ].map(tab => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                title={tab.title || tab.label}
                className={`
                  w-full sm:w-auto sm:min-w-[100px]
                  flex items-center justify-center gap-1 sm:gap-1.5
                  px-2 sm:px-3 py-2 sm:py-2.5
                  rounded-xl text-[11px] sm:text-xs font-bold
                  transition-all whitespace-nowrap
                  ${isActive
                    ? 'bg-[var(--accent)] text-[var(--bg-primary)] shadow-md'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5'
                  }
                `}
              >
                <span className="text-sm sm:text-base leading-none shrink-0" aria-hidden="true">{tab.icon}</span>
                <span className="truncate">{tab.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
          <div className="lg:col-span-7 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-sm font-extrabold text-[var(--text-primary)]">📊 Flussi Mensili</h3>
              <InfoIcon
                onClick={() => openInfo({
                  title: 'Flussi Mensili',
                  intro: 'Un colpo d\'occhio sull\'andamento finanziario degli ultimi 12 mesi.',
                  sections: [
                    { icon: '👀', title: 'Cosa stai guardando', body: 'Barre verdi = entrate, barre rosse = uscite, linea gialla = saldo cumulativo (la "ricchezza" che si accumula o si erode mese dopo mese).' },
                    { icon: '🎯', title: 'A cosa serve', body: 'Capire la tendenza di fondo: stai risparmiando in modo costante? Il saldo cresce o cala? Ci sono mesi "fuori scala" da investigare?' },
                    { icon: '💡', title: 'Come leggerlo', body: 'Saldo piatto = entrate e uscite si equivalgono. Saldo in discesa = stai bruciando riserve. Saldo in salita regolare = stile di vita sostenibile. Una linea che scende in un mese specifico = quel mese ha avuto una spesa straordinaria.' },
                    { icon: '🎯', title: 'Caso d\'uso', body: 'Se a marzo la linea del saldo scende bruscamente, clicca su marzo (cambiando mese dal selettore) e guarda cosa è successo: probabilmente una spesa una tantum o un mese di entrate basse.' }
                  ]
                })}
                label="Informazioni sui flussi mensili"
              />
            </div>
            <p className="text-[10px] text-[var(--text-secondary)] mb-3">Entrate, uscite e saldo cumulativo</p>
            <div className="w-full h-[240px] sm:h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={monthlyTrend} margin={{ top: 5, right: 5, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.3} vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: 'var(--text-secondary)', fontSize: 11, fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip fmt={fmt} />} wrapperStyle={{ zIndex: 100 }} />
                  <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '8px' }} />
                  <Bar dataKey="income" fill="var(--success)" name="Entrate" radius={[4,4,0,0]} maxBarSize={24} />
                  <Bar dataKey="expense" fill="var(--danger)" name="Spese" radius={[4,4,0,0]} maxBarSize={24} />
                  <Line type="monotone" dataKey="balance" stroke="var(--accent)" strokeWidth={2} name="Saldo Cumulativo" dot={{ r: 3, fill: 'var(--accent)', strokeWidth: 1.5, stroke: 'var(--bg-primary)' }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-sm font-extrabold text-[var(--text-primary)]">🎯 Distribuzione Spese</h3>
              <InfoIcon
                onClick={() => openInfo({
                  title: 'Distribuzione Spese',
                  intro: 'La fotografia di come si ripartiscono le tue spese per categoria nel periodo selezionato.',
                  sections: [
                    { icon: '👀', title: 'Cosa stai guardando', body: 'Ogni fetta è una categoria. La sua ampiezza è proporzionale a quanto hai speso in quella categoria rispetto al totale.' },
                    { icon: '🎯', title: 'A cosa serve', body: 'Vedere in un colpo la categoria dominante. Spesso non è quella che immaginiamo: il "Cibo" che sembra ovunque, o "Shopping" sottovalutato.' },
                    { icon: '👆', title: 'Come usarla', body: 'Clicca su una fetta per aprire il dettaglio dei movimenti di quella categoria: elenco transazioni, totale, andamento 12 mesi.' },
                    { icon: '💡', title: 'Come leggerlo', body: 'Una fetta che occupa più di un terzo del cerchio è dominante: è lì che si concentrano le tue scelte economiche. Se ne hai 2-3 grandi, puoi agire con precisione.' }
                  ]
                })}
                label="Informazioni sulla distribuzione spese"
              />
            </div>
            <p className="text-[10px] text-[var(--text-secondary)] mb-1">Clicca su una fetta per vedere i movimenti</p>
            {pieData.length > 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center">
                <div className="w-full h-[200px] sm:h-[230px] relative">
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-0">
                    <span className="text-[9px] uppercase font-bold text-[var(--text-secondary)] tracking-widest">Totale</span>
                    <span className="text-base font-black text-[var(--danger)] tabular-nums">-{fmt(stats.totalExpense)}</span>
                  </div>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value" onClick={handlePieClick} className="cursor-pointer outline-none" isAnimationActive={false}>
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} stroke="transparent" strokeWidth={2.5} />
                        ))}
                      </Pie>
                      <Tooltip content={<PieTooltip fmt={fmt} />} wrapperStyle={{ zIndex: 100 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {topCategory && (
                  <div className="flex items-center gap-2 text-[10px] text-[var(--text-secondary)] mt-1 pt-2 border-t border-[var(--border)] w-full justify-center">
                    <span>Top categoria:</span>
                    <span className="font-bold text-[var(--text-primary)]">{topCategory.emoji} {topCategory.name}</span>
                    <span className="text-[var(--danger)] font-bold tabular-nums">-{fmt(topCategory.value)}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs text-[var(--text-secondary)]">Nessuna spesa nel periodo</div>
            )}
          </div>
        </div>
      )}

      {/* CATEGORIES */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
          <div className="lg:col-span-7 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-3">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-extrabold text-[var(--text-primary)] flex items-center gap-1.5">
                    <span className="text-base">💹</span> Rapporto di Risparmio
                  </h3>
                  <InfoIcon
                    onClick={() => openInfo({
                      title: 'Rapporto di Risparmio',
                      intro: 'La percentuale di entrate che non hai speso, mese per mese.',
                      sections: [
                        { icon: '👀', title: 'Cosa stai guardando', body: 'La linea verde è il tasso di risparmio: formula (Entrate − Uscite) / Entrate × 100. Un valore del 20% significa che per ogni 100€ guadagnati ne hai risparmiati 20.' },
                        { icon: '🎯', title: 'A cosa serve', body: 'Misurare la tua capacità di risparmio nel tempo, indipendentemente dal livello assoluto delle entrate. Se le entrate variano tanto mese per mese, il tasso è più significativo del saldo assoluto.' },
                        { icon: '💡', title: 'Come leggerlo', body: '20% è un buon target. Sopra 30% = eccellente. Sotto 10% = margine limitato. Se il tasso oscilla molto (10% un mese, 40% l\'altro), stai vivendo con entrate molto variabili o spese irregolari.' }
                      ]
                    })}
                    label="Informazioni sul rapporto di risparmio"
                  />
                </div>
                <p className="text-[10px] text-[var(--text-secondary)]">Tasso di risparmio mese per mese</p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-2xl font-black text-[var(--success)] tabular-nums">{stats.savingsRate.toFixed(1)}%</span>
                <p className="text-[9px] text-[var(--text-secondary)]">Tasso attuale</p>
              </div>
            </div>
            {savingsRateData.length > 0 ? (
              <div className="w-full h-[200px] sm:h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={savingsRateData} margin={{ top: 5, right: 5, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.3} vertical={false} />
                    <XAxis dataKey="month" tick={{ fill: 'var(--text-secondary)', fontSize: 11, fontWeight: 600 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                    <Tooltip content={<SavingsRateTooltip fmt={fmt} />} wrapperStyle={{ zIndex: 100 }} />
                    <Area type="monotone" dataKey="savingsRate" fill="var(--success)" fillOpacity={0.15} stroke="var(--success)" strokeWidth={2} name="Risparmio" />
                    <Line type="monotone" dataKey="savingsRate" stroke="var(--success)" strokeWidth={2.5} dot={{ r: 3, fill: 'var(--success)' }} activeDot={{ r: 5 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[200px] flex items-center justify-center text-xs text-[var(--text-secondary)]">Dati insufficienti per calcolare il rapporto</div>
            )}
            {savingsRateData.length > 0 && (
              <div className="flex justify-between text-[9px] text-[var(--text-secondary)] font-medium pt-2 border-t border-[var(--border)] mt-2">
                <span>Min: {Math.min(...savingsRateData.map(d => d.savingsRate)).toFixed(1)}%</span>
                <span>Media: {(savingsRateData.reduce((s, d) => s + d.savingsRate, 0) / savingsRateData.length).toFixed(1)}%</span>
                <span>Max: {Math.max(...savingsRateData.map(d => d.savingsRate)).toFixed(1)}%</span>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-sm">
  <div className="flex items-center gap-2 mb-3 flex-wrap">
    <h3 className="text-sm font-extrabold text-[var(--text-primary)] flex items-center gap-2">
      <span className="text-base">📉</span> Confronto mese scorso
    </h3>
    <InfoIcon
      onClick={() => openInfo({
        title: 'Confronto con il mese scorso',
        intro: 'La variazione di spesa per ogni categoria tra il mese selezionato e quello **precedente**.',
        sections: [
          { icon: '👀', title: 'Cosa stai guardando', body: 'Per ogni categoria: quanto hai speso **questo mese**, quanto il **mese scorso**, la variazione percentuale (badge **verde**/**rosso**) e la differenza assoluta.' },
          { icon: '🎯', title: 'A cosa serve', body: 'Capire **cosa è cambiato**: hai aumentato il cibo? Hai smesso di spendere in una categoria? Utile per verificare se i tuoi buoni propositi hanno avuto effetto.' },
          { icon: '💡', title: 'Come leggerlo', body: '**Verde** = hai speso meno (bene). **Rosso** = hai speso di più (attenzione). Le variazioni **superiori al 30%** appaiono anche negli insight automatici: sono i segnali più significativi.' },
          { icon: '⚠️', title: 'Attenzione', body: 'Una variazione del **+50%** su una categoria da 10€ significa poco in assoluto. Guarda sempre anche il **numero assoluto** per contestualizzare.' }
        ]
      })}
      label="Informazioni sul confronto mensile"
    />
    <span className="text-xs font-medium text-[var(--text-secondary)] bg-white/5 px-2 py-0.5 rounded-full ml-auto">
      {monthFilter === 'all' ? 'N/D' : 'per categoria'}
    </span>
  </div>

  {monthFilter === 'all' ? (
    <div className="flex items-center justify-center py-8 text-xs text-[var(--text-secondary)] text-center px-4">
      Seleziona un mese per confrontare le spese.
    </div>
  ) : categoryComparison.length === 0 ? (
    <div className="flex items-center justify-center py-8 text-xs text-[var(--text-secondary)] text-center px-4">
      Nessuna spesa nel mese corrente o precedente.
    </div>
  ) : (
    <div className="divide-y divide-[var(--border)]">
      {categoryComparison.map(cat => (
        <div key={cat.name} className="py-2.5 flex items-center justify-between text-xs hover:bg-white/5 px-2 rounded-xl transition-colors">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: `${cat.color}20` }}>
              <span className="text-sm">{cat.emoji}</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[var(--text-primary)] font-bold text-sm truncate">{cat.name}</p>
              <p className="text-[9px] text-[var(--text-secondary)]">Mese scorso: {fmt(cat.previous)}</p>
            </div>
          </div>
          <div className="flex flex-col items-end shrink-0">
            <div className="flex items-center gap-1.5">
              <span className="font-black text-sm tabular-nums">{fmt(cat.current)}</span>
              {cat.hasData && cat.previous !== 0 && (
                <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full tabular-nums ${cat.isHigher ? 'bg-[var(--danger)]/20 text-[var(--danger)]' : 'bg-[var(--success)]/20 text-[var(--success)]'}`}>
                  {cat.isHigher ? '▲' : '▼'} {Math.abs(cat.percentage).toFixed(1)}%
                </span>
              )}
            </div>
            <p className="text-[9px] text-[var(--text-secondary)] tabular-nums">
              {cat.isHigher ? `+${fmt(cat.diff)}` : cat.diff === 0 ? 'uguale' : `-${fmt(Math.abs(cat.diff))}`}
            </p>
          </div>
        </div>
      ))}
    </div>
  )}
</div>

          <div className="lg:col-span-12">
            <BudgetVsActual data={budgetVsActual} fmt={fmt} onInfo={openInfo} />
          </div>

          <div className="lg:col-span-7">
            <TopNotes notes={topNotes} fmt={fmt} onInfo={openInfo} />
          </div>

          <div className="lg:col-span-5 space-y-4 sm:space-y-5">
            {concentration && <ConcentrationCard concentration={concentration} fmt={fmt} onInfo={openInfo} />}
            <TopSingleTransactions transactions={topSingleTransactions} fmt={fmt} onInfo={openInfo} />
          </div>

          <div className="lg:col-span-12 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col">
            <div className="flex items-center gap-2 mb-3">
              <h3 className="text-sm font-extrabold text-[var(--text-primary)]">📋 Dettaglio Categorie</h3>
              <button
                onClick={() => setShowCategoryInfo(true)}
                className="w-8 h-8 sm:w-7 sm:h-7 rounded-full bg-[var(--accent)]/20 text-[var(--accent)] text-xs font-bold flex items-center justify-center hover:bg-[var(--accent)]/30 transition-colors shrink-0"
                aria-label="Informazioni"
              >i</button>
              <span className="text-[10px] text-[var(--text-secondary)] ml-1 hidden sm:inline">Clicca su una categoria per vedere i movimenti</span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-x-6 content-start">
              {categoryData.length > 0 ? (
                categoryData.map(cat => (
                  <button
                    key={`${cat.type}-${cat.name}`}
                    onClick={() => handleHistoryClick(cat)}
                    className="w-full text-left py-2.5 flex items-center justify-between text-xs hover:bg-white/5 px-2 rounded-xl transition-colors group border-b border-[var(--border)]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: `${cat.color}20` }}>
                        <span className="text-sm">{cat.emoji}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[var(--text-primary)] font-bold text-sm truncate">{cat.name}</p>
                        <p className="text-[9px] text-[var(--text-secondary)]">{cat.count} movimenti</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {cat.expense > 0 && <span className="text-[var(--danger)] font-black text-sm tabular-nums">-{fmt(cat.expense)}</span>}
                      {cat.income > 0 && <span className="text-[var(--success)] font-black text-sm tabular-nums">+{fmt(cat.income)}</span>}
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 text-[var(--text-secondary)] group-hover:text-[var(--accent)] transition-colors">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                      </svg>
                    </div>
                  </button>
                ))
              ) : (
                <div className="col-span-full flex items-center justify-center py-8 text-xs text-[var(--text-secondary)]">Nessuna categoria con movimenti</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* HABITS */}
      {activeTab === 'habits' && (
        <div className="space-y-4 sm:space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
            <div className="lg:col-span-7">
              <CalendarHeatmap transactions={referenceMonthTransactions} month={referenceMonth} fmt={fmt} onInfo={openInfo} />
            </div>
            <div className="lg:col-span-5">
              <SpendingByWeekday data={spendingByWeekday} fmt={fmt} onInfo={openInfo} />
            </div>
          </div>

          {recurringVsOneTime && <RecurringVsOneTime data={recurringVsOneTime} fmt={fmt} onInfo={openInfo} />}

          <AmountDistribution distribution={amountDistribution} fmt={fmt} onInfo={openInfo} />

          {rule503020 && <Rule503020 data={rule503020} onInfo={openInfo} />}
        </div>
      )}

      {/* TREND */}
      {activeTab === 'trend' && (
        <div className="space-y-4 sm:space-y-5">
          <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-6 shadow-sm">
            <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
              <div className="flex items-start gap-2 flex-1 min-w-0">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-extrabold text-[var(--text-primary)] mb-1">📈 Andamento Temporale</h3>
                    <InfoIcon
                      onClick={() => openInfo({
                        title: 'Andamento Temporale',
                        intro: 'L\'evoluzione di entrate, uscite e saldo cumulativo negli ultimi 12 mesi, con la tendenza "smoothed" delle spese.',
                        sections: [
                          { icon: '👀', title: 'Cosa stai guardando', body: 'Le linee verde (entrate) e rossa (uscite) sono i dati grezzi. La linea azzurra è la "media mobile a 3 mesi" delle spese: attenua i picchi e mostra la tendenza reale. La linea gialla è il saldo cumulativo.' },
                          { icon: '🎯', title: 'A cosa serve', body: 'Vedere la tendenza di fondo delle spese al netto delle oscillazioni mensili. Se la linea grezza "rimbalza" ma la media mobile è piatta, il tuo stile di vita è stabile. Se la media mobile sale, stai spendendo sistematicamente di più.' },
                          { icon: '💡', title: 'Come leggerlo', body: 'Media mobile crescente = spese in aumento costante. Media mobile piatta = stabilità. Media mobile in calo = stai riducendo. È lo strumento che distingue "rumore" da "tendenza".' }
                        ]
                      })}
                      label="Informazioni sull'andamento temporale"
                    />
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">Evoluzione di entrate, uscite e saldo cumulativo negli ultimi 12 mesi</p>
                </div>
              </div>
              {yoyComparison && (
                <div className={`px-3 py-1.5 rounded-full text-[10px] font-bold shrink-0 ${yoyComparison.isHigher ? 'bg-[var(--danger)]/15 text-[var(--danger)] border border-[var(--danger)]/30' : 'bg-[var(--success)]/15 text-[var(--success)] border border-[var(--success)]/30'}`}>
                  YoY: {yoyComparison.isHigher ? '▲' : '▼'} {Math.abs(yoyComparison.percentage).toFixed(1)}%
                </div>
              )}
            </div>
            <div className="w-full h-[280px] sm:h-[340px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyTrendWithMA} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.35} />
                  <XAxis dataKey="month" tick={{ fill: 'var(--text-secondary)', fontSize: 11, fontWeight: 600 }} />
                  <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                  <Tooltip content={<CustomTooltip fmt={fmt} />} wrapperStyle={{ zIndex: 100 }} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  <Line type="monotone" dataKey="income" stroke="var(--success)" strokeWidth={2.5} name="Entrate" dot={{ r: 3 }} activeDot={{ r: 5 }} />
                  <Line type="monotone" dataKey="expense" stroke="var(--danger)" strokeWidth={2.5} name="Spese" dot={{ r: 3 }} activeDot={{ r: 5 }} />
                  <Line type="monotone" dataKey="movingAvgExpense" stroke="#38BDF8" strokeWidth={3} name="Media mobile 3 mesi" dot={{ r: 3, fill: '#38BDF8', stroke: 'var(--bg-primary)', strokeWidth: 1.5 }} activeDot={{ r: 5 }} connectNulls />
                  <Line type="monotone" dataKey="balance" stroke="var(--accent)" strokeWidth={3} name="Saldo Cumulativo" dot={{ r: 4, fill: 'var(--accent)', stroke: 'var(--bg-primary)', strokeWidth: 1.5 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {yoyComparison && (
            <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-sm font-extrabold text-[var(--text-primary)]">📆 Anno su Anno</h3>
                <InfoIcon
                  onClick={() => openInfo({
                    title: 'Confronto anno su anno (YoY)',
                    intro: 'Le tue spese di questo mese confrontate con lo stesso mese dell\'anno precedente.',
                    sections: [
                      { icon: '👀', title: 'Cosa stai guardando', body: 'Tre numeri: quanto hai speso nel mese selezionato, quanto nello stesso mese dello scorso anno, e la differenza.' },
                      { icon: '🎯', title: 'A cosa serve', body: 'Misura la crescita reale al netto della stagionalità. Il confronto col mese scorso (MoM) è "rumoroso": a dicembre spendi di più per i regali, ma non è necessariamente un peggioramento. Il YoY ti dice se rispetto allo scorso dicembre stai gestendo meglio o peggio.' },
                      { icon: '💡', title: 'Come leggerlo', body: 'Una variazione del +5% è normale (inflazione, vita che cambia). Sopra il +15% merita attenzione. Sotto il -10% è un miglioramento significativo. Il badge in alto nel grafico principale mostra sempre il YoY del mese selezionato.' }
                    ]
                  })}
                  label="Informazioni sul confronto anno su anno"
                />
              </div>
              <p className="text-[10px] text-[var(--text-secondary)] mb-3">Confronto tra {referenceMonthLabel} e lo stesso mese dello scorso anno</p>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <div className="bg-white/5 rounded-xl p-3">
                  <p className="text-[9px] text-[var(--text-secondary)] uppercase tracking-wider mb-1">Quest'anno</p>
                  <p className="text-sm sm:text-base font-black text-[var(--danger)] tabular-nums truncate">{fmt(stats.totalExpense)}</p>
                </div>
                <div className="bg-white/5 rounded-xl p-3">
                  <p className="text-[9px] text-[var(--text-secondary)] uppercase tracking-wider mb-1">Anno scorso</p>
                  <p className="text-sm sm:text-base font-black text-[var(--text-secondary)] tabular-nums truncate">{fmt(yoyComparison.prevExpense)}</p>
                </div>
                <div className="bg-white/5 rounded-xl p-3">
                  <p className="text-[9px] text-[var(--text-secondary)] uppercase tracking-wider mb-1">Differenza</p>
                  <p className={`text-sm sm:text-base font-black tabular-nums truncate ${yoyComparison.isHigher ? 'text-[var(--danger)]' : 'text-[var(--success)]'}`}>
                    {yoyComparison.diff > 0 ? '+' : ''}{fmt(yoyComparison.diff)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* INFO MODAL */}
      {infoModal && createPortal(
        <InfoModal info={infoModal} onClose={() => setInfoModal(null)} />,
        document.body
      )}

      {/* CATEGORY HISTORY MODAL */}
      {categoryHistoryCategory && createPortal(
        <CategoryHistoryModal
          category={categoryHistoryCategory}
          transactions={categoryTransactions}
          groupedTransactions={groupedCategoryTransactions}
          total={categoryTransactionsTotal}
          periodLabel={categoryPeriodLabel}
          history={categoryHistory}
          activeTab={historyTab}
          onChangeTab={setHistoryTab}
          onClose={() => setCategoryHistoryCategory(null)}
          onGoToTransactions={() => { setCategoryHistoryCategory(null); navigate('/transactions') }}
          fmt={fmt}
        />,
        document.body
      )}

      {/* CATEGORY INFO MODAL */}
      {showCategoryInfo && createPortal(
        <CategoryInfoModal onClose={() => setShowCategoryInfo(false)} />,
        document.body
      )}

      {/* FOOTER */}
      <footer className="pt-4 border-t border-[var(--border)] text-center">
        <p className="text-[9px] sm:text-[10px] text-[var(--text-secondary)] opacity-40 font-medium">
          Fin.Io · Analytics Dashboard · {isAllTimeMode ? `Riferimento ${referenceMonthLabel}` : referenceMonthLabel}
          {' · '}{stats.count} transazioni
        </p>
      </footer>
    </div>
  )
}

// ============================================================
// CATEGORY INFO MODAL (locale)
// ============================================================
function CategoryInfoModal({ onClose }) {
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  return (
    <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-md flex items-end sm:items-center justify-center p-3 sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-full sm:max-w-lg bg-[var(--bg-secondary)] border border-[var(--border)] rounded-3xl shadow-2xl max-h-[85vh] max-h-[85dvh] sm:max-h-[85dvh] overflow-y-auto overscroll-contain p-4 sm:p-6 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-6 animate-zoom-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
            <span>📋</span> Dettaglio Categorie
          </h3>
          <button onClick={onClose} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-2xl leading-none">&times;</button>
        </div>
        <div className="space-y-4 text-sm text-[var(--text-secondary)]">
          <p>Clicca su una categoria (o su una fetta della torta) per aprire il dettaglio dei suoi movimenti.</p>
          <div className="bg-white/5 rounded-xl p-4 space-y-2">
            <p className="text-[var(--text-primary)] font-medium">🧭 Cosa trovi nel dettaglio</p>
            <ul className="space-y-1.5 text-xs sm:text-sm list-disc list-inside">
              <li><strong>Transazioni</strong>: l'elenco completo dei movimenti della categoria, raggruppati per mese.</li>
              <li><strong>Andamento</strong>: il grafico degli ultimi 12 mesi per quella categoria.</li>
              <li>Se hai selezionato un mese, il dettaglio si riferisce a quel mese; con "Tutto l'anno" vedi gli ultimi 12 mesi.</li>
            </ul>
          </div>
          <div className="bg-white/5 rounded-xl p-3 text-center text-xs text-[var(--text-secondary)] italic">
            I dati sono basati sulle tue transazioni registrate.
          </div>
        </div>
        <button onClick={onClose} className="w-full mt-4 px-4 py-2 rounded-full text-sm font-medium bg-[var(--accent)] text-[var(--bg-primary)] hover:bg-[var(--accent-hover)] transition-colors">
          Ho capito
        </button>
      </div>
    </div>
  )
}