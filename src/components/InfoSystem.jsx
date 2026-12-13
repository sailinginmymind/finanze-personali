import { useEffect } from 'react'

// ============================================================
// MARKDOWN INLINE (per i testi delle info)
// Supporta **grassetto**, *corsivo* e `codice`
// ============================================================
export function renderInline(text) {
  if (!text) return null
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g
  const tokens = []
  let lastIndex = 0
  let match
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) })
    const raw = match[0]
    if (raw.startsWith('**')) tokens.push({ type: 'bold', value: raw.slice(2, -2) })
    else if (raw.startsWith('`')) tokens.push({ type: 'code', value: raw.slice(1, -1) })
    else if (raw.startsWith('*')) tokens.push({ type: 'italic', value: raw.slice(1, -1) })
    lastIndex = match.index + raw.length
  }
  if (lastIndex < text.length) tokens.push({ type: 'text', value: text.slice(lastIndex) })
  return tokens.map((t, i) => {
    if (t.type === 'bold') return <strong key={i} className="font-bold text-[var(--text-primary)]">{t.value}</strong>
    if (t.type === 'code') return <code key={i} className="px-1 py-0.5 rounded bg-black/25 text-[var(--accent)] font-mono text-[0.9em]">{t.value}</code>
    if (t.type === 'italic') return <em key={i} className="italic">{t.value}</em>
    return <span key={i}>{t.value}</span>
  })
}

// Palette per i badge colorati delle sezioni
export const SECTION_COLORS = {
  '👀': { bg: 'bg-blue-500/10', border: 'border-blue-500/25', icon: 'text-blue-400' },
  '🎯': { bg: 'bg-[var(--accent)]/10', border: 'border-[var(--accent)]/25', icon: 'text-[var(--accent)]' },
  '💡': { bg: 'bg-amber-500/10', border: 'border-amber-500/25', icon: 'text-amber-400' },
  '⚠️': { bg: 'bg-red-500/10', border: 'border-red-500/25', icon: 'text-red-400' },
  '✅': { bg: 'bg-[var(--success)]/10', border: 'border-[var(--success)]/25', icon: 'text-[var(--success)]' },
  '🎉': { bg: 'bg-emerald-500/10', border: 'border-emerald-500/25', icon: 'text-emerald-400' },
  '✍️': { bg: 'bg-purple-500/10', border: 'border-purple-500/25', icon: 'text-purple-400' },
  '👆': { bg: 'bg-cyan-500/10', border: 'border-cyan-500/25', icon: 'text-cyan-400' },
  '🧭': { bg: 'bg-teal-500/10', border: 'border-teal-500/25', icon: 'text-teal-400' },
  '📊': { bg: 'bg-violet-500/10', border: 'border-violet-500/25', icon: 'text-violet-400' }
}

// ============================================================
// BOTTONE INFO (riutilizzabile ovunque)
// ============================================================
export function InfoIcon({ onClick, label = 'Informazioni', size = 'md' }) {
  const sizes = {
    sm: 'w-6 h-6 sm:w-5 sm:h-5 text-[10px]',
    md: 'w-7 h-7 sm:w-6 sm:h-6 text-xs',
    lg: 'w-8 h-8 sm:w-7 sm:h-7 text-sm'
  }
  return (
    <button
      onClick={onClick}
      className={`${sizes[size]} rounded-full bg-[var(--accent)]/15 hover:bg-[var(--accent)]/30 text-[var(--accent)] font-bold flex items-center justify-center transition-colors shrink-0 active:scale-90`}
      aria-label={label}
      title={label}
    >
      i
    </button>
  )
}

// ============================================================
// MODALE INFO (centrato, con header gradiente e sezioni colorate)
// ============================================================
export function InfoModal({ info, onClose }) {
  useEffect(() => {
    const original = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = original }
  }, [])

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  if (!info) return null

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="
          w-full max-w-full sm:max-w-lg
          bg-[var(--bg-secondary)] border border-[var(--border)]
          rounded-3xl shadow-2xl
          max-h-[88vh] max-h-[88dvh]
          flex flex-col overflow-hidden
          animate-zoom-in
        "
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="info-modal-title"
      >
        {/* Header con gradiente accent */}
        <div className="relative px-5 pt-5 pb-4 bg-gradient-to-br from-[var(--accent)]/15 via-[var(--accent)]/5 to-transparent border-b border-[var(--border)] shrink-0">
          <div className="flex justify-between items-start gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-xl bg-[var(--accent)]/20 flex items-center justify-center shrink-0">
                <span className="text-xl">{info.headerIcon || '💡'}</span>
              </div>
              <h3 id="info-modal-title" className="text-base sm:text-lg font-bold text-[var(--text-primary)] flex-1 min-w-0">
                {info.title}
              </h3>
            </div>
            <button
              onClick={onClose}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-2xl leading-none p-1 shrink-0 transition-colors"
              aria-label="Chiudi"
            >
              &times;
            </button>
          </div>
          {info.intro && (
            <p className="text-xs sm:text-sm text-[var(--text-primary)]/80 italic mt-3 leading-relaxed">
              {renderInline(info.intro)}
            </p>
          )}
        </div>

        {/* Sezioni scrollabili */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-2.5">
          {info.sections?.map((s, i) => {
            const colors = SECTION_COLORS[s.icon] || SECTION_COLORS['💡']
            return (
              <div key={i} className={`rounded-xl border ${colors.border} ${colors.bg} p-3 sm:p-3.5`}>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className={`text-base shrink-0 ${colors.icon}`}>{s.icon}</span>
                  <p className={`text-xs sm:text-sm font-bold ${colors.icon}`}>{s.title}</p>
                </div>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                  {renderInline(s.body)}
                </p>
              </div>
            )
          })}
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 pt-3 border-t border-[var(--border)] shrink-0">
          <button
            onClick={onClose}
            className="w-full px-4 py-2.5 rounded-full text-sm font-medium bg-[var(--accent)] text-[var(--bg-primary)] hover:bg-[var(--accent-hover)] transition-colors"
          >
            Ho capito
          </button>
        </div>
      </div>
    </div>
  )
}