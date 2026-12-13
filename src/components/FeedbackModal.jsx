import { useState, useRef, useEffect } from 'react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'

export default function FeedbackModal({ onClose }) {
  const { user } = useAuth()
  const [feedbackType, setFeedbackType] = useState('suggestion')
  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [message, setMessage] = useState('')
  const [email, setEmail] = useState('')
  const modalRef = useRef(null)

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  const handleOverlayClick = (e) => {
    if (modalRef.current && !modalRef.current.contains(e.target)) onClose()
  }

  const getFeedbackLabel = (type) => {
    const map = {
      bug: '🐛 Segnalazione bug',
      suggestion: '💡 Suggerimento',
      feature: '🚀 Richiesta funzionalità',
      other: '📝 Altro'
    }
    return map[type] || type
  }

  // 👇 LOGICA DI APERTURA IN NUOVA FINESTRA
  const triggerMailto = () => {
    const subject = `[Fin.Io] ${getFeedbackLabel(feedbackType)}`
    
    const profileEmail = user?.email || email || 'Non specificata'
    
    const body = `
Tipo: ${getFeedbackLabel(feedbackType)}
Valutazione: ${rating} ⭐
Email mittente (profilo): ${profileEmail}

Messaggio:
${message}

---
Inviato dall'app Fin.Io (PWA)
    `
    const mailtoUrl = `mailto:alexandruchiscop@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.trim())}`

    // 🛑 QUESTO È IL FIX PER IL PC: apriamo in una nuova finestra/scheda
    const newWindow = window.open(mailtoUrl, '_blank')

    // Controllo di sicurezza: se il browser blocca il popup, cadiamo nel fallback
    if (!newWindow || newWindow.closed || typeof newWindow.closed === 'undefined') {
      window.location.href = mailtoUrl
    }

    onClose()
  }

  const handleSendMail = (e) => {
    e.preventDefault()
    if (!message.trim()) {
      toast.error('Per favore, scrivi un messaggio.')
      return
    }

    // Toast di conferma prima di aprire la mail
    toast.custom((t) => (
      <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 shadow-2xl flex flex-col gap-3 max-w-sm animate-zoom-in">
        <div className="flex items-center gap-2">
          <span className="text-lg">📧</span>
          <p className="text-sm font-semibold text-[var(--text-primary)]">Aprire il client di posta?</p>
        </div>
        <p className="text-xs text-[var(--text-secondary)]">
          Il link si aprirà in una nuova finestra, la tua app resterà aperta.
        </p>
        <div className="flex gap-2 justify-end mt-1">
          <button 
            onClick={() => toast.dismiss(t.id)} 
            className="text-xs font-medium px-3 py-1.5 bg-white/5 rounded-full text-[var(--text-secondary)] hover:bg-white/10 transition-colors"
          >
            Annulla
          </button>
          <button 
            onClick={() => { 
              toast.dismiss(t.id); 
              triggerMailto(); 
            }} 
            className="text-xs font-medium px-3 py-1.5 bg-[var(--accent)] text-[var(--bg-primary)] rounded-full hover:bg-[var(--accent-hover)] transition-colors"
          >
            Apri client
          </button>
        </div>
      </div>
    ), { 
      duration: 10000,
      position: 'bottom-center',
    })
  }

  const handleKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      handleSendMail(e)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4"
      onClick={handleOverlayClick}
    >
      <div
        ref={modalRef}
        className="w-full sm:max-w-md bg-[var(--bg-secondary)] border border-[var(--border)] rounded-3xl p-6 shadow-2xl max-h-[85vh] overflow-y-auto animate-zoom-in"
      >
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
            <span>💬</span> Invia feedback
          </h2>
          <button
            onClick={onClose}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-2xl leading-none transition-colors"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSendMail} className="space-y-4">
          {/* Tipo di feedback */}
          <div>
            <label className="text-xs text-[var(--text-secondary)] block mb-1 font-medium">
              Tipo di feedback
            </label>
            <select
              value={feedbackType}
              onChange={(e) => setFeedbackType(e.target.value)}
              className="w-full bg-white/5 border border-[var(--border)] rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50 appearance-none cursor-pointer"
            >
              <option value="bug">🐛 Segnalazione bug</option>
              <option value="suggestion">💡 Suggerimento</option>
              <option value="feature">🚀 Richiesta funzionalità</option>
              <option value="other">📝 Altro</option>
            </select>
          </div>

          {/* 🌟 Valutazione a Stelle */}
          <div>
            <label className="text-xs text-[var(--text-secondary)] block mb-1 font-medium">
              Valutazione (quanto ti piace l'app?)
            </label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="text-2xl transition-colors focus:outline-none"
                >
                  <span className={star <= (hoverRating || rating) ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)] opacity-30'}>
                    ★
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Email (opzionale) */}
          <div>
            <label className="text-xs text-[var(--text-secondary)] block mb-1 font-medium">
              La tua email (opzionale)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="esempio@email.com"
              className="w-full bg-white/5 border border-[var(--border)] rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
            />
            <p className="text-[10px] text-[var(--text-secondary)] mt-1">
              Inseriscila solo se desideri ricevere una risposta.
            </p>
          </div>

          {/* Messaggio */}
          <div>
            <label className="text-xs text-[var(--text-secondary)] block mb-1 font-medium flex justify-between">
              <span>Messaggio <span className="text-[var(--danger)]">*</span></span>
              <span className="text-[var(--text-secondary)]">{message.length}/500</span>
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value.slice(0, 500))}
              onKeyDown={handleKeyDown}
              placeholder="Raccontaci cosa ti piace, cosa miglioreresti o cosa non funziona..."
              rows={4}
              maxLength={500}
              required
              className="w-full bg-white/5 border border-[var(--border)] rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50 resize-none"
            />
            <p className="text-[10px] text-[var(--text-secondary)] mt-1">
              Premi <kbd className="px-1 py-0.5 bg-white/5 rounded text-[9px]">Cmd</kbd> + <kbd className="px-1 py-0.5 bg-white/5 rounded text-[9px]">Enter</kbd> per inviare.
            </p>
          </div>

          <div className="bg-white/5 rounded-xl px-4 py-2.5 border border-[var(--border)]/50">
            <p className="text-[10px] text-[var(--text-secondary)] flex items-center gap-2">
              <span>📧</span>
              Il feedback verrà inviato tramite la tua app di posta a <span className="text-[var(--text-primary)] font-medium">alexandruchiscop@gmail.com</span>
            </p>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-full text-sm font-medium bg-white/5 text-[var(--text-primary)] hover:bg-white/10 transition-colors"
            >
              Annulla
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2.5 rounded-full text-sm font-medium bg-[var(--accent)] text-[var(--bg-primary)] hover:bg-[var(--accent-hover)] transition-colors active:scale-95 flex items-center justify-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
              </svg>
              Invia feedback
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}