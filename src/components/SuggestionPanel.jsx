import { useState, useEffect } from 'react'
import { useTransactionPatterns } from '../hooks/useTransactionPatterns'
import { useTransactions } from '../context/TransactionContext'
import { usePrivacy } from '../context/PrivacyContext'
import { formatCurrency, maskCurrency } from '../utils/format'
import { InfoIcon } from './InfoSystem'

export default function SuggestionPanel({ onInfo }) {
  const { suggestions, hasSuggestions } = useTransactionPatterns()
  const { addTransaction } = useTransactions()
  const { isPrivacyEnabled } = usePrivacy()
  const [dismissedSuggestions, setDismissedSuggestions] = useState([])
  const [isExpanded, setIsExpanded] = useState(true)

  useEffect(() => {
    try {
      const saved = localStorage.getItem('dismissed_suggestions')
      if (saved) {
        setDismissedSuggestions(JSON.parse(saved))
      }
    } catch (e) {}
  }, [])

  useEffect(() => {
    localStorage.setItem('dismissed_suggestions', JSON.stringify(dismissedSuggestions))
  }, [dismissedSuggestions])

  const handleAddSuggestion = (suggestion) => {
    const today = new Date().toISOString().split('T')[0]
    addTransaction({
      type: suggestion.type,
      amount: suggestion.avgAmount,
      category: suggestion.category,
      date: today,
      note: `${suggestion.pattern === 'daily' ? '☀️ ' : suggestion.pattern === 'weekly' ? '📅 ' : '📆 '}Transazione ricorrente`
    })
    setDismissedSuggestions(prev => [...prev, getSuggestionId(suggestion)])
  }

  const handleDismiss = (suggestion) => {
    setDismissedSuggestions(prev => [...prev, getSuggestionId(suggestion)])
  }

  const getSuggestionId = (s) => `${s.type}-${s.category}-${s.pattern}`

  const fmt = isPrivacyEnabled ? maskCurrency : formatCurrency

  const activeSuggestions = suggestions.filter(
    s => !dismissedSuggestions.includes(getSuggestionId(s)) && !isNaN(Number(s.avgAmount))
  )

  if (!hasSuggestions || activeSuggestions.length === 0) {
    return null
  }

  const patternLabels = {
    daily: 'Giornaliera',
    weekly: 'Settimanale',
    monthly: 'Mensile',
  }

  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 shadow-lg">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-lg shrink-0">🧠</span>
          <h3 className="text-sm font-semibold text-[var(--text-primary)] truncate">
            Attività usuali
          </h3>
          <span className="text-xs text-[var(--text-secondary)] bg-white/5 px-2 py-0.5 rounded-full shrink-0 tabular-nums">
            {activeSuggestions.length}
          </span>
          <InfoIcon
            size="sm"
            onClick={() => onInfo?.({
              title: 'Attività usuali',
              headerIcon: '🧠',
              intro: 'Suggerimenti automatici di **spese ricorrenti** che Fin.Io ha riconosciuto dai tuoi pattern di spesa.',
              sections: [
                { icon: '👀', title: 'Cosa stai guardando', body: 'Ogni riga è un **pattern ricorrente** riconosciuto: stessa categoria, importo simile, nota simile, almeno **3 occorrenze negli ultimi 90 giorni**. Il sistema ti propone di aggiungere la transazione con un tap.' },
                { icon: '🎯', title: 'Come funzionano', body: 'Il riconoscimento si basa su tre segnali: **categoria**, **importo** (tolleranza stretta) e **nota**. Se hai speso €3,50 in "Cibo" con nota "Caffè" ogni mattina per 5 giorni, il sistema lo riconosce come pattern **giornaliero**.' },
                { icon: '📊', title: 'I tipi di pattern', body: '**Giornaliero** (gap medio < 2 giorni, ≥ 5 occorrenze). **Settimanale** (stesso giorno della settimana, gap 5-9 giorni). **Mensile** (gap 25-35 giorni). **Occasionale** (≥ 3 occorrenze ma non regolari).' },
                { icon: '👆', title: 'Come usarlo', body: '**Aggiungi** = crea subito la transazione con importo/categoria/nota precompilati. **✕** = ignora il suggerimento (persistente, non ricomparirà per quella combinazione).' },
                { icon: '💡', title: 'Suggerimento', body: 'Per migliorare il riconoscimento, usa note **brevi e coerenti**: sempre "Caffè" (non "caffè", "caffetteria", "bar"). Più sei consistente, più i suggerimenti sono precisi.' }
              ]
            })}
            label="Informazioni sulle attività usuali"
          />
        </div>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors shrink-0"
          aria-label={isExpanded ? 'Comprimi attività usuali' : 'Espandi attività usuali'}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            className={`w-4 h-4 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
          </svg>
        </button>
      </div>

      {isExpanded && (
        <div className="space-y-2">
          {activeSuggestions.map((suggestion, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-2 bg-white/5 rounded-xl px-3 py-2 hover:bg-white/10 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-sm shrink-0"
                  style={{ backgroundColor: `${suggestion.color}20` }}
                >
                  <span>{suggestion.emoji}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {suggestion.category}
                    </span>
                    <span className="text-[10px] text-[var(--text-secondary)] bg-white/5 px-1.5 py-0.5 rounded-full shrink-0">
                      {patternLabels[suggestion.pattern]}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                    <span>
                      {suggestion.type === 'expense' ? 'Spesa' : 'Entrata'}
                    </span>
                    <span>·</span>
                    <span className="font-medium text-[var(--text-primary)] tabular-nums">
                      {fmt(suggestion.avgAmount)}
                    </span>
                    {suggestion.pattern === 'weekly' && (
                      <>
                        <span>·</span>
                        <span>Ogni {suggestion.dayName}</span>
                      </>
                    )}
                    {suggestion.pattern === 'monthly' && (
                      <>
                        <span>·</span>
                        <span>Mensile</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex gap-1 shrink-0">
                <button
                  onClick={() => handleDismiss(suggestion)}
                  className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-2 py-1 rounded hover:bg-white/5 transition-colors"
                  aria-label="Ignora suggerimento"
                >
                  ✕
                </button>
                <button
                  onClick={() => handleAddSuggestion(suggestion)}
                  className="text-xs font-medium bg-[var(--accent)] text-[var(--bg-primary)] px-3 py-1 rounded-full hover:bg-[var(--accent-hover)] transition-colors active:scale-95"
                >
                  Aggiungi
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}