import { formatNumber } from './format'

/**
 * Converte un valore formattato (es. "1.234,56") in un numero
 */
export function parseFormattedNumber(value) {
  if (!value || value === '') return 0
  
  // Rimuovi i punti (separatori delle migliaia), sostituisci la virgola con il punto
  const clean = value.toString().replace(/\./g, '').replace(',', '.')
  const num = parseFloat(clean)
  return isNaN(num) ? 0 : num
}

/**
 * Formatta un numero per la visualizzazione in input
 */
export function formatInputValue(value) {
  if (value === '' || value === null || value === undefined) return ''
  const num = typeof value === 'number' ? value : parseFormattedNumber(value)
  if (num === 0) return ''
  return formatNumber(num)
}

/**
 * Gestisce il cambio di un input formattato
 * Permette solo cifre, virgola e punto
 */
export function sanitizeInputValue(value) {
  return value.replace(/[^0-9,.]/g, '')
}