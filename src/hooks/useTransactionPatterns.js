import { useMemo } from 'react'
import { useTransactions } from '../context/TransactionContext'

/**
 * Analizza le transazioni per trovare pattern ricorrenti
 * - Riconosce singole transazioni che si ripetono (stessa categoria, importo, nota)
 * - Suggerisce la transazione specifica, non una media di categoria
 */
export function useTransactionPatterns() {
  const { transactions } = useTransactions()

  return useMemo(() => {
    const now = new Date()
    const ninetyDaysAgo = new Date(now)
    ninetyDaysAgo.setDate(now.getDate() - 90)
    
    const recentTransactions = transactions.filter(t => 
      new Date(t.date) >= ninetyDaysAgo
    )

    // ============================================================
    // 1. RAGGRUPPA PER TRANSAZIONE SPECIFICA (categoria + importo + nota)
    // ============================================================
    const groups = {}
    recentTransactions.forEach(t => {
      // Crea una chiave unica per la transazione specifica
      const key = `${t.type}-${t.category}-${t.amount}-${t.note || ''}`
      if (!groups[key]) {
        groups[key] = []
      }
      groups[key].push(t)
    })

    const patterns = []

    Object.entries(groups).forEach(([key, items]) => {
      // 👇 ALMENO 3 OCCORRENZE per essere considerato un pattern
      if (items.length < 3) return

      const firstItem = items[0]
      const type = firstItem.type
      const category = firstItem.category
      
      // 👇 Converti in numero e controlla la validità
      const amount = Number(firstItem.amount)
      // Se l'importo non è un numero valido, salta questo gruppo
      if (isNaN(amount)) return

      const note = firstItem.note || ''

      // ============================================================
      // 2. ANALISI DELLA FREQUENZA (giorni della settimana)
      // ============================================================
      const dayMap = {}
      items.forEach(t => {
        const date = new Date(t.date)
        const day = date.getDay()
        if (!dayMap[day]) dayMap[day] = []
        dayMap[day].push(t)
      })

      let maxDay = null
      let maxCount = 0
      Object.entries(dayMap).forEach(([day, dayItems]) => {
        if (dayItems.length > maxCount) {
          maxCount = dayItems.length
          maxDay = parseInt(day)
        }
      })

      // Calcola i giorni tra le transazioni consecutive
      const sortedDates = items.map(t => new Date(t.date)).sort((a, b) => a - b)
      const gaps = []
      for (let i = 1; i < sortedDates.length; i++) {
        const diff = (sortedDates[i] - sortedDates[i-1]) / (1000 * 60 * 60 * 24)
        gaps.push(Math.round(diff))
      }

      // Calcola la media dei giorni tra le transazioni
      const avgGap = gaps.length > 0 ? gaps.reduce((a, b) => a + b, 0) / gaps.length : 0

      // ============================================================
      // 3. CLASSIFICAZIONE DEL PATTERN
      // ============================================================
      let pattern = 'occasional'
      let confidence = 0
      let dayName = null

      // Pattern GIORNALIERO (gap medio < 2 giorni)
      if (avgGap < 2 && items.length >= 5) {
        pattern = 'daily'
        confidence = Math.min(items.length / 10, 1)
      }
      // Pattern SETTIMANALE (stesso giorno della settimana)
      else if (maxCount >= 3 && items.length >= 3 && avgGap >= 5 && avgGap <= 9) {
        pattern = 'weekly'
        confidence = Math.min(items.length / 8, 1)
        dayName = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'][maxDay]
      }
      // Pattern MENSILE (circa ogni 28-31 giorni)
      else if (avgGap >= 25 && avgGap <= 35 && items.length >= 3) {
        pattern = 'monthly'
        confidence = Math.min(items.length / 6, 1)
      }
      // Pattern OCCASIONALE (se ha almeno 3 occorrenze ma non si ripete regolarmente)
      else if (items.length >= 3) {
        pattern = 'occasional'
        confidence = Math.min(items.length / 6, 1)
      }

      // Calcola la data più recente
      const sortedByDate = [...items].sort((a, b) => 
        new Date(b.date) - new Date(a.date)
      )
      const lastDate = new Date(sortedByDate[0].date)

      // ============================================================
      // 4. DECISIONE DI SUGGERIRE
      // ============================================================
      const today = new Date()
      const daysSinceLast = Math.floor((today - lastDate) / (1000 * 60 * 60 * 24))
      
      let shouldSuggest = false

      // Suggerisci solo se la confidenza è sufficiente
      if (confidence > 0.3) {
        if (pattern === 'daily' && daysSinceLast >= 1) {
          shouldSuggest = true
        } else if (pattern === 'weekly' && maxDay === today.getDay() && daysSinceLast >= 3) {
          shouldSuggest = true
        } else if (pattern === 'monthly' && daysSinceLast >= 25) {
          shouldSuggest = true
        } else if (pattern === 'occasional' && daysSinceLast >= 7) {
          // Per pattern occasionali, suggerisci dopo almeno una settimana
          shouldSuggest = true
        }
      }

      // ============================================================
      // 5. COSTRUZIONE DEL SUGGERIMENTO
      // ============================================================
      if (confidence > 0.3) {
        patterns.push({
          type,
          category,
          amount: Math.round(amount * 100) / 100, // Importo esatto, non una media
          note,
          pattern,
          confidence,
          lastDate: lastDate.toISOString().split('T')[0],
          maxDay,
          dayName,
          items: items.length,
          shouldSuggest,
          emoji: getCategoryEmoji(category, type),
          color: getCategoryColor(category, type),
        })
      }
    })

    // Ordina per confidenza
    patterns.sort((a, b) => b.confidence - a.confidence)

    const suggestions = patterns.filter(p => p.shouldSuggest)
    const history = patterns.filter(p => !p.shouldSuggest)

    return {
      patterns,
      suggestions,
      history,
      hasSuggestions: suggestions.length > 0,
    }
  }, [transactions])
}

// ============================================================
// UTILITY PER EMOJI E COLORI
// ============================================================
function getCategoryEmoji(category, type) {
  const emojiMap = {
    'Cibo': '🍔',
    'Trasporti': '🚗',
    'Casa': '🏠',
    'Salute': '💊',
    'Intrattenimento': '🎬',
    'Altro': '📦',
    'Stipendio': '💼',
    'Freelance': '💻',
    'Regalo': '🎁',
    'Investimenti': '📈',
  }
  return emojiMap[category] || (type === 'expense' ? '📌' : '💰')
}

function getCategoryColor(category, type) {
  const colorMap = {
    'Cibo': '#F59E0B',
    'Trasporti': '#3B82F6',
    'Casa': '#8B5CF6',
    'Salute': '#EC4899',
    'Intrattenimento': '#10B981',
    'Altro': '#EF4444',
    'Stipendio': '#10B981',
    'Freelance': '#3B82F6',
    'Regalo': '#F59E0B',
    'Investimenti': '#8B5CF6',
  }
  return colorMap[category] || '#64748B'
}