import { useState, useRef, useCallback } from 'react'
import { useData } from '../context/DataProvider'
import { useOnlineStatus } from '../hooks/useOnlineStatus'

export default function PullToRefresh({ children }) {
  const { refreshData } = useData()
  const isOnline = useOnlineStatus()

  const [pullProgress, setPullProgress] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const lastRefreshTime = useRef(0)
  const startY = useRef(0)

  const handleTouchStart = useCallback((e) => {
    if (window.scrollY > 0) return
    startY.current = e.touches[0].clientY
  }, [])

  const handleTouchMove = useCallback((e) => {
    if (isRefreshing) return
    if (window.scrollY > 0) return

    const currentY = e.touches[0].clientY
    const diff = currentY - startY.current

    if (diff > 0) {
      const progress = Math.min(diff / 150, 1)
      setPullProgress(progress)
    }
  }, [isRefreshing])

  const handleTouchEnd = useCallback(async () => {
    if (isRefreshing) return

    if (pullProgress > 0.4) {
      setIsRefreshing(true)
      setPullProgress(0)

      const now = Date.now()

      try {
        // 1. Mostra SEMPRE l'animazione di caricamento (pausa visiva di 800ms)
        await new Promise(resolve => setTimeout(resolve, 800))

        // 2. Decidiamo se interrogare davvero Supabase (rispettando il debounce di 10 secondi)
        const shouldQuerySupabase = isOnline && (now - lastRefreshTime.current >= 10000)

        if (shouldQuerySupabase) {
          lastRefreshTime.current = now
          await refreshData()
          console.log('🔄 Sincronizzazione con Supabase completata')
        } else if (!isOnline) {
          await refreshData()
        } else {
          console.log('🔄 De-bounce attivo: utilizzo cache locale')
        }
      } catch (err) {
        console.error('Pull to refresh fallito:', err)
      } finally {
        setIsRefreshing(false)
      }
    } else {
      setPullProgress(0)
    }
  }, [pullProgress, isOnline, refreshData, isRefreshing])

  return (
    <div
      className="relative min-h-full"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Indicatore di refresh */}
      <div
        className="absolute top-0 left-0 right-0 flex justify-center items-center pointer-events-none transition-all duration-300 z-10"
        style={{
          transform: `translateY(${isRefreshing ? '20px' : pullProgress > 0 ? '10px' : '-40px'})`,
          opacity: isRefreshing ? 1 : pullProgress > 0.3 ? 1 : 0
        }}
      >
        {/* 👇 MODIFICATO: Box con effetto pulsante, bordo e colore arancione */}
        <div 
          className={`rounded-full px-4 py-2 shadow-lg flex items-center gap-2 transition-all duration-300 ${
            isRefreshing 
              ? 'bg-[var(--accent)]/15 border-[var(--accent)]/40 ring-2 ring-[var(--accent)]/30 animate-pulse' 
              : 'bg-[var(--bg-secondary)] border border-[var(--border)]'
          }`}
        >
          {isRefreshing ? (
            <>
              {/* Spinner arancione */}
              <div className="w-4 h-4 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
              <span className="text-xs font-medium text-[var(--text-secondary)]">Aggiornamento...</span>
            </>
          ) : (
            <>
              {/* Freccia arancione */}
              <svg 
                xmlns="http://www.w3.org/2000/svg" 
                fill="none" 
                viewBox="0 0 24 24" 
                strokeWidth={2.5} 
                stroke="currentColor" 
                className={`w-4 h-4 text-[var(--accent)] transition-all ${
                  pullProgress > 0.5 ? 'scale-110 translate-y-1' : ''
                }`}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
              </svg>
              <span className="text-xs font-medium text-[var(--text-secondary)]">Rilascia per aggiornare</span>
            </>
          )}
        </div>
      </div>

      {/* Contenuto della pagina (Dashboard) */}
      <div
        className="w-full transition-transform duration-300"
        style={{
          transform: `translateY(${isRefreshing ? '60px' : pullProgress * 40 + 'px'})`
        }}
      >
        {children}
      </div>
    </div>
  )
}