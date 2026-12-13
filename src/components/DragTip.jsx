import { useState, useEffect } from 'react'

const STORAGE_KEY = 'finio_drag_tip_dismissed'

export default function DragTip() {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const dismissed = localStorage.getItem(STORAGE_KEY)
    if (!dismissed) {
      setIsVisible(true)
    }
  }, [])

  const handleDismiss = () => {
    localStorage.setItem(STORAGE_KEY, 'true')
    setIsVisible(false)
  }

  if (!isVisible) return null

  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--accent)]/30 rounded-2xl px-4 py-3 shadow-lg animate-fade-in">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-xl">👆</span>
          <div>
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Tieni premuto su una card per riordinarla
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Trascina le card nella posizione che preferisci
            </p>
          </div>
        </div>
        <button
          onClick={handleDismiss}
          className="shrink-0 text-[var(--text-secondary)] hover:text-[var(--text-primary)] p-1 rounded-lg hover:bg-white/10 transition-colors"
          aria-label="Chiudi suggerimento"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  )
}