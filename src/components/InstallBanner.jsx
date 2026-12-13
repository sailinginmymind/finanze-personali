import { useState, useEffect } from 'react'

export default function InstallBanner() {
  const [showBanner, setShowBanner] = useState(false)
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [platform, setPlatform] = useState('') // 'android', 'ios', 'desktop'
  const [isStandalone, setIsStandalone] = useState(false)
  const [hasPrompt, setHasPrompt] = useState(false) // 👈 tiene traccia se il prompt è disponibile

  useEffect(() => {
    const isStandaloneMode = window.matchMedia('(display-mode: standalone)').matches
    setIsStandalone(isStandaloneMode)

    if (isStandaloneMode) {
      setShowBanner(false)
      return
    }

    const dismissed = localStorage.getItem('installBannerDismissed')
    if (dismissed) {
      const diff = Date.now() - parseInt(dismissed)
      const days = diff / (1000 * 60 * 60 * 24)
      if (days < 7) {
        setShowBanner(false)
        return
      }
    }

    const userAgent = navigator.userAgent
    const isIOS = /iPad|iPhone|iPod/.test(userAgent) && !window.MSStream
    const isAndroid = /Android/.test(userAgent)
    const isDesktop = !isIOS && !isAndroid

    if (isIOS) {
      setPlatform('ios')
      if (!window.navigator.standalone) {
        setShowBanner(true)
      }
      return
    }

    if (isAndroid) {
      setPlatform('android')
      const handler = (e) => {
        e.preventDefault()
        setDeferredPrompt(e)
        setHasPrompt(true)
        setShowBanner(true)
      }
      window.addEventListener('beforeinstallprompt', handler)
      return () => {
        window.removeEventListener('beforeinstallprompt', handler)
      }
    }

    if (isDesktop) {
      setPlatform('desktop')
      const handler = (e) => {
        e.preventDefault()
        setDeferredPrompt(e)
        setHasPrompt(true)
        setShowBanner(true)
      }
      window.addEventListener('beforeinstallprompt', handler)

      // Se dopo 3 secondi non è stato catturato, mostra il banner comunque
      setTimeout(() => {
        // 👇 Controllo: se non è già visibile, mostralo
        if (!showBanner) {
          setShowBanner(true)
        }
      }, 3000)

      return () => {
        window.removeEventListener('beforeinstallprompt', handler)
      }
    }
  }, [showBanner])

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt()
      const result = await deferredPrompt.userChoice
      if (result.outcome === 'accepted') {
        console.log('✅ App installata!')
        localStorage.setItem('installBannerDismissed', Date.now().toString())
        setShowBanner(false)
      } else {
        console.log('❌ Installazione rifiutata')
        localStorage.setItem('installBannerDismissed', Date.now().toString())
        setShowBanner(false)
      }
      setDeferredPrompt(null)
      return
    }

    if (platform === 'ios') {
      alert(
        '📱 Per aggiungere Fin.Io alla schermata Home:\n\n' +
        '1. Tocca il pulsante "Condividi" (⬆️).\n' +
        '2. Scorri verso il basso e tocca "Aggiungi alla schermata Home".\n' +
        '3. Tocca "Aggiungi" in alto a destra.'
      )
      return
    }

    if (platform === 'desktop') {
      const isChrome = /Chrome/.test(navigator.userAgent) && !/Edg/.test(navigator.userAgent)
      const isEdge = /Edg/.test(navigator.userAgent)
      const isFirefox = /Firefox/.test(navigator.userAgent)
      const isSafari = /Safari/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent)

      let instructions = '💻 Per installare Fin.Io sul desktop:\n\n'
      if (isChrome) {
        instructions += '1. Clicca sull\'icona di installazione nella barra degli indirizzi (🔽).\n' +
                       '2. Clicca "Installa".\n\n' +
                       'Oppure:\n' +
                       '1. Clicca sul menu ⋮ in alto a destra.\n' +
                       '2. Seleziona "Installa app..." o "Crea collegamento".'
      } else if (isEdge) {
        instructions += '1. Clicca sul menu ⋯ in alto a destra.\n' +
                       '2. Vai su "App" → "Installa questo sito come app".'
      } else if (isFirefox) {
        instructions += '1. Clicca sul menu ☰ in alto a destra.\n' +
                       '2. Seleziona "Installa app" o "Aggiungi alla schermata Home".'
      } else if (isSafari) {
        instructions += '1. Clicca su "Condividi" (⬆️) nella barra degli strumenti.\n' +
                       '2. Clicca "Aggiungi alla schermata Home".'
      } else {
        instructions += '1. Cerca l\'icona di installazione nella barra degli indirizzi.\n' +
                       '2. Segui le istruzioni del tuo browser.'
      }
      alert(instructions)
      localStorage.setItem('installBannerDismissed', Date.now().toString())
      setShowBanner(false)
    }
  }

  const handleDismiss = () => {
    setShowBanner(false)
    localStorage.setItem('installBannerDismissed', Date.now().toString())
  }

  if (!showBanner || isStandalone) return null

  let title = 'Aggiungi Fin.Io alla home'
  let subtitle = 'Accedi più velocemente alle tue finanze.'
  let buttonText = 'Installa'

  if (platform === 'ios') {
    title = 'Aggiungi Fin.Io alla schermata Home'
    subtitle = 'Accedi con un tocco dalla schermata principale.'
    buttonText = 'Istruzioni'
  } else if (platform === 'desktop') {
    title = 'Installa Fin.Io sul desktop'
    subtitle = 'Usa Fin.Io come app standalone sul tuo computer.'
    // 👇 Cambiamo il testo del pulsante in base alla disponibilità del prompt
    buttonText = hasPrompt ? 'Installa' : 'Scopri come'
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl p-4 shadow-2xl animate-slide-up md:left-1/2 md:right-auto md:max-w-md md:-translate-x-1/2">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--accent)] to-[var(--accent-hover)] flex items-center justify-center text-lg font-bold text-[var(--bg-primary)] shadow-lg shrink-0">
          F
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-semibold text-[var(--text-primary)]">
            {title}
          </h4>
          <p className="text-xs text-[var(--text-secondary)] truncate">
            {subtitle}
          </p>
        </div>
        <div className="flex gap-1 shrink-0">
          <button
            onClick={handleDismiss}
            className="px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            Non ora
          </button>
          <button
            onClick={handleInstall}
            className="px-4 py-1.5 text-xs font-medium bg-[var(--accent)] text-[var(--bg-primary)] rounded-full hover:bg-[var(--accent-hover)] transition-colors active:scale-95"
          >
            {buttonText}
          </button>
        </div>
      </div>
    </div>
  )
}