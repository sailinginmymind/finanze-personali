import { useRef, useEffect } from 'react'

/**
 * Hook che gestisce la selezione automatica del testo al focus
 * e l'invio con il tasto Enter
 * 
 * @param {Function} onSubmit - Funzione da eseguire quando si preme Enter
 * @returns {Object} - Riferimento e handler da applicare all'input
 */
export function useAutoSelectInput(onSubmit) {
  const inputRef = useRef(null)

  // Seleziona tutto il testo al focus
  const handleFocus = (e) => {
    // Seleziona tutto il testo dopo un breve delay per assicurarsi che il focus sia avvenuto
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.select()
      }
    }, 0)
  }

  // Gestisce il tasto Enter
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && onSubmit) {
      e.preventDefault()
      onSubmit()
    }
  }

  // Al montaggio, se l'input è già focalizzato, seleziona il testo
  useEffect(() => {
    if (inputRef.current && document.activeElement === inputRef.current) {
      inputRef.current.select()
    }
  }, [])

  return {
    ref: inputRef,
    onFocus: handleFocus,
    onKeyDown: handleKeyDown,
  }
}