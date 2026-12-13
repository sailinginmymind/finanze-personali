import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'

export default function ChangelogPage() {
  const [changelog, setChangelog] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()
  const containerRef = useRef(null)

  useEffect(() => {
    const baseUrl = import.meta.env.BASE_URL || '/'
    const changelogPath = `${baseUrl}changelog.json`

    fetch(changelogPath)
      .then(res => {
        if (!res.ok) throw new Error('File non trovato')
        return res.json()
      })
      .then(data => {
        setChangelog(data)
        setLoading(false)
      })
      .catch(() => {
        setLoading(false)
      })
  }, [])

  const goBack = () => {
    navigate(-1)
  }

  const getVersionIcon = (version, index) => {
    if (index === 0) return '🚀'
    if (version.includes('fix') || version.includes('bug')) return '🐛'
    if (version.includes('feature') || version.includes('nuova')) return '✨'
    return '📦'
  }

  const getBadgeColor = (index) => {
    if (index === 0) return 'bg-[var(--accent)] text-[var(--bg-primary)]'
    if (index === 1) return 'bg-[var(--accent)]/20 text-[var(--accent)]'
    return 'bg-white/5 text-[var(--text-secondary)]'
  }

  const getBadgeText = (index) => {
    if (index === 0) return 'Ultima'
    if (index === 1) return 'Recent'
    return ''
  }

  return (
    <div ref={containerRef} className="h-full overflow-y-auto pb-8">
      {/* ============================================================ */}
      {/* HEADER CON GESTIONE NOTCH */}
      {/* ============================================================ */}
      <div 
        className="sticky top-0 z-10 bg-[var(--bg-primary)]/95 backdrop-blur-sm pb-3"
        style={{ 
          paddingTop: 'env(safe-area-inset-top, 16px)',
          paddingTop: 'max(16px, env(safe-area-inset-top))'
        }}
      >
        <div className="flex items-center gap-4 px-4 sm:px-6">
          <div className="flex-1 min-w-0">
            <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
              <span className="text-2xl sm:text-3xl">📋</span>
              <span className="bg-gradient-to-r from-[var(--accent)] to-[var(--accent-hover)] bg-clip-text text-transparent truncate">
                Cosa c'è di nuovo
              </span>
              <span className="hidden sm:inline-block text-xs font-medium bg-[var(--accent)]/20 text-[var(--accent)] px-2.5 py-0.5 rounded-full whitespace-nowrap">
                v{changelog[0]?.version || '1.0.0'}
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5 truncate">
              {changelog.length > 0
                ? `Ultimo aggiornamento: ${new Date(changelog[0].date).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })} · ${changelog.length} versioni`
                : 'Tutti gli aggiornamenti di Fin.Io'}
            </p>
          </div>

          {/* 👇 PULSANTE INDIETRO PIÙ GRANDE E SEMPRE VISIBILE */}
          <button
            onClick={goBack}
            className="flex items-center gap-2 text-sm font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors px-4 py-2 rounded-full hover:bg-[var(--accent)]/10 shrink-0"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
            <span>Indietro</span>
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* CONTENUTO */}
      {/* ============================================================ */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-10 h-10 border-4 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : changelog.length === 0 ? (
        <div className="text-center py-16 text-[var(--text-secondary)]">
          <div className="text-4xl mb-3">📭</div>
          <p className="text-sm">Nessuna versione registrata.</p>
        </div>
      ) : (
        <div className="relative pl-6 pr-4 sm:pr-6">
          <div className="absolute left-1.5 top-2 bottom-0 w-0.5 bg-[var(--border)]" />

          {changelog.map((entry, index) => {
            const isLatest = index === 0
            const delay = index * 100

            return (
              <div
                key={entry.version}
                className="relative mb-6 animate-fade-in"
                style={{ animationDelay: `${delay}ms` }}
              >
                <div
                  className={`absolute -left-[22px] top-0.5 w-4 h-4 rounded-full border-2 ${
                    isLatest
                      ? 'border-[var(--accent)] bg-[var(--accent)] shadow-lg shadow-[var(--accent)]/30'
                      : 'border-[var(--border)] bg-[var(--bg-secondary)]'
                  }`}
                />

                <div
                  className={`bg-[var(--bg-secondary)] border rounded-2xl p-5 shadow-lg transition-all hover:shadow-xl hover:border-[var(--text-secondary)]/10 ${
                    isLatest
                      ? 'border-[var(--accent)]/40 shadow-[var(--accent)]/5'
                      : 'border-[var(--border)]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{getVersionIcon(entry.version, index)}</span>
                      <span className="text-lg font-bold text-[var(--text-primary)]">
                        v{entry.version}
                      </span>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${getBadgeColor(index)}`}>
                        {getBadgeText(index)}
                      </span>
                    </div>
                    <span className="text-sm text-[var(--text-secondary)]">
                      {new Date(entry.date).toLocaleDateString('it-IT', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-[var(--text-primary)] mb-3">
                    {entry.title}
                  </h3>

                  <ul className="space-y-1.5">
                    {entry.changes.map((change, idx) => (
                      <li key={idx} className="text-sm text-[var(--text-secondary)] flex items-start gap-2.5 group">
                        <span className="text-[var(--accent)] mt-1 text-xs opacity-60 group-hover:opacity-100 transition-opacity">
                          ▸
                        </span>
                        <span className="leading-relaxed">{change}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="text-center pt-8 pb-2">
        <p className="text-[10px] text-[var(--text-secondary)] opacity-50">
          Fin.Io · {changelog.length} versioni rilasciate
        </p>
      </div>
    </div>
  )
}