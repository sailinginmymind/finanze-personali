import { useState, useEffect } from 'react'

const VERSION_KEY = 'finio_app_version'
const VERSION_SEEN_KEY = 'finio_version_seen'

export default function UpdateBanner() {
  const [showBanner, setShowBanner] = useState(false)
  const [newVersion, setNewVersion] = useState('')
  const [changelog, setChangelog] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    const currentVersion = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '0.0.0'
    const savedVersion = localStorage.getItem(VERSION_KEY)
    const seenVersion = localStorage.getItem(VERSION_SEEN_KEY)

    // 👇 COSTRUISCI IL PERCORSO CORRETTO CON IL BASENAME
    const baseUrl = import.meta.env.BASE_URL || '/'
    const changelogPath = `${baseUrl}changelog.json`

    fetch(changelogPath)
      .then(res => {
        if (!res.ok) throw new Error('File non trovato')
        return res.json()
      })
      .then(data => {
        const currentEntry = data.find(entry => entry.version === currentVersion)
        if (currentEntry) {
          setChangelog(currentEntry.title || '')
        }
      })
      .catch(() => {
        setChangelog('L\'app è stata aggiornata con nuove funzionalità e miglioramenti.')
      })

    if (!savedVersion) {
      localStorage.setItem(VERSION_KEY, currentVersion)
      localStorage.setItem(VERSION_SEEN_KEY, 'true')
      setShowBanner(false)
      return
    }

    if (savedVersion !== currentVersion && seenVersion !== currentVersion) {
      setNewVersion(currentVersion)
      setShowBanner(true)
    } else {
      setShowBanner(false)
    }

    localStorage.setItem(VERSION_KEY, currentVersion)
  }, [])

  const handleDismiss = () => {
    setShowBanner(false)
    localStorage.setItem(VERSION_SEEN_KEY, newVersion || 'true')
  }

  const handleReload = () => {
    setIsLoading(true)
    window.location.reload()
  }

  if (!showBanner) return null

  return (
    <div className="fixed bottom-20 left-4 right-4 z-50 bg-[var(--bg-secondary)] border border-[var(--accent)]/30 rounded-xl p-4 shadow-2xl animate-slide-up md:left-1/2 md:right-auto md:max-w-md md:-translate-x-1/2 md:bottom-8">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[var(--accent)]/20 flex items-center justify-center text-xl shrink-0">
          🎉
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-semibold text-[var(--text-primary)]">
              Nuova versione disponibile
            </h4>
            <span className="text-xs font-medium text-[var(--accent)] bg-[var(--accent)]/20 px-2 py-0.5 rounded-full">
              v{newVersion}
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            {changelog || 'L\'app è stata aggiornata con nuove funzionalità e miglioramenti.'}
          </p>
        </div>
        <div className="flex flex-col gap-1 shrink-0">
          <button
            onClick={handleDismiss}
            className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors px-2 py-0.5"
          >
            ✕
          </button>
        </div>
      </div>
      <div className="flex gap-2 mt-3 ml-13">
        <button
          onClick={handleDismiss}
          className="px-4 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          Più tardi
        </button>
        <button
          onClick={handleReload}
          disabled={isLoading}
          className="px-4 py-1.5 text-xs font-medium bg-[var(--accent)] text-[var(--bg-primary)] rounded-full hover:bg-[var(--accent-hover)] transition-colors active:scale-95 flex items-center gap-1.5"
        >
          {isLoading ? (
            <>
              <span className="w-3 h-3 border-2 border-[var(--bg-primary)] border-t-transparent rounded-full animate-spin" />
              Aggiornando...
            </>
          ) : (
            'Aggiorna ora'
          )}
        </button>
      </div>
    </div>
  )
}