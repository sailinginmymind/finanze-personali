import { useState, useEffect, useRef } from 'react'

/**
 * Input per importi con formattazione italiana (punto migliaia, virgola decimali)
 * Accetta e restituisce valori numerici (number) tramite onChange
 * Supporta onEnter per il tasto Invio e onKeyDown per altri tasti.
 */
export default function AmountInput({ 
  value, 
  onChange, 
  placeholder, 
  className, 
  autoFocus, 
  onKeyDown,
  onEnter,        // 👈 Aggiunta questa prop
  ...props 
}) {
  const [displayValue, setDisplayValue] = useState('')
  const inputRef = useRef(null)
  const isInternalUpdate = useRef(false)

  // Formatta un numero in stringa italiana
  const formatNumber = (num) => {
    if (num === undefined || num === null || isNaN(num)) return ''
    return new Intl.NumberFormat('it-IT', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }).format(num)
  }

  // Parser di stringa italiana -> numero
  const parseItalianNumber = (str) => {
    if (!str || str.trim() === '') return null
    // Rimuovi tutti i punti (separatori migliaia)
    // Sostituisci la virgola con il punto per i decimali
    const normalized = str.replace(/\./g, '').replace(',', '.')
    const num = parseFloat(normalized)
    return isNaN(num) ? null : num
  }

  // Aggiorna il display quando value cambia dall'esterno
  useEffect(() => {
    if (!isInternalUpdate.current) {
      setDisplayValue(value !== undefined && value !== null && value !== '' ? formatNumber(value) : '')
    }
    isInternalUpdate.current = false
  }, [value])

  const handleChange = (e) => {
    const raw = e.target.value
    // Rimuovi tutti i caratteri non numerici (mantieni cifre, punto e virgola)
    const cleaned = raw.replace(/[^0-9,.]/g, '')
    setDisplayValue(cleaned)

    // Prova a parsare il valore
    const parsed = parseItalianNumber(cleaned)
    if (parsed !== null) {
      isInternalUpdate.current = true
      onChange?.(parsed)
    } else if (cleaned === '' || cleaned === '0' || cleaned === '0,') {
      // Permetti valori vuoti o 0
      isInternalUpdate.current = true
      onChange?.(0)
    }
    // Se il parsing fallisce per input parziale (es. "1," o "1.23") non chiamiamo onChange
  }

  const handleFocus = (e) => {
    e.target.select()
    props.onFocus?.(e)
  }

  const handleBlur = (e) => {
    // Al blur, formatta il numero se valido
    if (displayValue && displayValue !== '') {
      const parsed = parseItalianNumber(displayValue)
      if (parsed !== null && !isNaN(parsed)) {
        setDisplayValue(formatNumber(parsed))
      }
    }
    props.onBlur?.(e)
  }

  // 👇 GESTORE INTELLIGENTE PER TASTO INVIO E KEYDOWN
  const handleKeyDown = (e) => {
    // Se viene premuto Enter, esegui onEnter (se passato)
    if (e.key === 'Enter' && onEnter) {
      onEnter()
    }
    // Esegui anche l'eventuale onKeyDown passato dall'esterno
    if (onKeyDown) {
      onKeyDown(e)
    }
  }

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode="decimal"
      placeholder={placeholder || '0,00'}
      value={displayValue}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown} // 👈 Qui usiamo il nostro gestore unificato
      className={className || 'w-full bg-white/5 border border-[var(--border)] rounded-xl px-4 py-3 text-[var(--text-primary)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50 transition-all'}
      {...props}
    />
  )
}