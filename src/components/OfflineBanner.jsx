import { useOnlineStatus } from '../hooks/useOnlineStatus'
import { useData } from '../context/DataProvider'

export default function OfflineBanner() {
  const isOnline = useOnlineStatus()
  const { isOfflineMode, refreshData } = useData()

  // Mostra il banner se la connessione è assente O se stiamo leggendo dalla cache
  if (isOnline && !isOfflineMode) return null

  return (
    <div className="sticky top-0 z-20 w-full shrink-0 bg-amber-500/90 backdrop-blur-sm text-[var(--bg-primary)] px-4 py-2.5 text-center text-xs font-medium shadow-lg flex items-center justify-center gap-3">
      <span className="flex items-center gap-1.5">
        <span className="text-base">📶</span>
        {!isOnline ? 'Nessuna connessione Internet.' : 'Modalità Offline (dati in cache).'}
      </span>
      
      {isOnline && isOfflineMode && (
        <button 
          onClick={() => window.location.reload()}
          className="bg-white/20 hover:bg-white/30 px-3 py-1 rounded-full transition-colors font-bold"
        >
          🔄 Riconnetti
        </button>
      )}
    </div>
  )
}