/**
 * Utility per la gestione del giorno di addebito degli abbonamenti.
 *
 * Convenzione:
 *  - 0  → "ultimo giorno del mese" (sentinella)
 *  - 1-31 → giorno specifico del mese
 *  - 'last' → accettato come alias di 0 (compatibilità futura)
 *
 * Se il giorno specificato non esiste nel mese (es. 31 a febbraio),
 * la data effettiva slitta all'ultimo giorno del mese.
 */

export const LAST_DAY_OF_MONTH = 0

/**
 * Converte qualsiasi input in un valore normalizzato:
 *  - numero 1-31
 *  - 0 se 'last' o invalido
 */
export function normalizeBillingDay(value) {
  if (value === 'last' || value === LAST_DAY_OF_MONTH || value === '0') {
    return LAST_DAY_OF_MONTH
  }
  const n = parseInt(value)
  if (isNaN(n) || n < 1) return LAST_DAY_OF_MONTH
  if (n > 31) return 31
  return n
}

/**
 * Restituisce le info sul giorno effettivo di addebito nel mese di `reference`.
 *
 * @param {number} billingDay - 0 (ultimo del mese) oppure 1-31
 * @param {Date} [reference] - data di riferimento (default: oggi)
 * @returns {{
 *   day: number,           // giorno effettivo nel mese
 *   date: Date,            // data completa dell'addebito
 *   wasShifted: boolean,   // true se il giorno nominale non esiste nel mese
 *   daysInMonth: number,   // giorni del mese di riferimento
 *   isLastDayMode: boolean,// true se modalità "ultimo del mese"
 *   nominalDay: number     // giorno nominale (solo se wasShifted)
 * }}
 */
export function getEffectiveBillingDate(billingDay, reference = new Date()) {
  const year = reference.getFullYear()
  const month = reference.getMonth()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  if (billingDay === LAST_DAY_OF_MONTH) {
    return {
      day: daysInMonth,
      date: new Date(year, month, daysInMonth),
      wasShifted: false,
      daysInMonth,
      isLastDayMode: true
    }
  }

  const day = normalizeBillingDay(billingDay)

  if (day > daysInMonth) {
    return {
      day: daysInMonth,
      date: new Date(year, month, daysInMonth),
      wasShifted: true,
      daysInMonth,
      isLastDayMode: false,
      nominalDay: day
    }
  }

  return {
    day,
    date: new Date(year, month, day),
    wasShifted: false,
    daysInMonth,
    isLastDayMode: false
  }
}

/**
 * Giorni che mancano al prossimo addebito.
 * Se il giorno non è ancora passato questo mese, considera il mese corrente;
 * altrimenti passa al mese successivo.
 */
export function daysUntilNextBilling(billingDay, reference = new Date()) {
  const today = new Date(reference)
  today.setHours(0, 0, 0, 0)

  const current = getEffectiveBillingDate(billingDay, today)

  if (current.date >= today) {
    return Math.max(0, Math.ceil((current.date - today) / (1000 * 60 * 60 * 24)))
  }

  const next = new Date(today.getFullYear(), today.getMonth() + 1, 1)
  const nextBilling = getEffectiveBillingDate(billingDay, next)
  return Math.ceil((nextBilling.date - today) / (1000 * 60 * 60 * 24))
}

/**
 * Etichetta breve: "Giorno 15" oppure "Ultimo del mese".
 */
export function getBillingLabel(billingDay) {
  if (billingDay === LAST_DAY_OF_MONTH) return 'Ultimo del mese'
  return `Giorno ${billingDay}`
}

/**
 * Etichetta con eventuale shift visibile nel mese di `reference`.
 * Esempi:
 *  - 15 in un mese con 31 gg → "Giorno 15"
 *  - 31 in un mese con 30 gg → "Giorno 31 (nov: 30)"
 *  - 0                         → "Ultimo del mese"
 */
export function getBillingLabelWithShift(billingDay, reference = new Date()) {
  if (billingDay === LAST_DAY_OF_MONTH) return 'Ultimo del mese'

  const info = getEffectiveBillingDate(billingDay, reference)
  if (info.wasShifted) {
    const monthLabel = reference.toLocaleDateString('it-IT', { month: 'short' })
    return `Giorno ${info.nominalDay} (${monthLabel}: ${info.day})`
  }
  return `Giorno ${billingDay}`
}