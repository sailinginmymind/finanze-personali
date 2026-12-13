import { useState, useEffect } from 'react'

export function useInstallPrompt() {
  const [installPrompt, setInstallPrompt] = useState(null)
  const [isInstallSupported, setIsInstallSupported] = useState(false)

  useEffect(() => {
    // Verifica se il browser supporta il prompt di installazione
    const isSupported = 'onbeforeinstallprompt' in window
    setIsInstallSupported(isSupported)

    const handleBeforeInstallPrompt = (e) => {
      // Previeni la visualizzazione automatica del banner (se vogliamo gestirlo noi)
      e.preventDefault()
      // Salva l'evento per usarlo dopo
      setInstallPrompt(e)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    }
  }, [])

  const triggerInstall = async () => {
    if (!installPrompt) return false

    try {
      // Mostra il prompt nativo
      const result = await installPrompt.prompt()
      // L'utente ha scelto di installare o ha cancellato
      setInstallPrompt(null) // Resetta il prompt (non può essere riutilizzato)
      return true
    } catch (error) {
      console.error('Errore durante l\'installazione:', error)
      return false
    }
  }

  // L'utente può installare SOLO se il browser supporta, abbiamo l'evento salvato e l'app non è già installata (Chrome lo sa da solo)
  const canInstall = isInstallSupported && installPrompt !== null

  return { canInstall, triggerInstall }
}