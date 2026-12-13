import { useState, memo, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom' // 👈 Aggiunto per il centraggio perfetto
import { useTransactions } from '../context/TransactionContext'

// Sub-componente per il modale dei dettagli (con blocco scroll)
function TransactionDetailsModal({ transaction, categories, fmtNumber, onClose, onEdit }) {
  // Blocca lo scroll del body quando il modale è aperto
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  const catInfo = 
    categories?.expense?.find(c => c.name === transaction.category) ||
    categories?.income?.find(c => c.name === transaction.category) ||
    { emoji: '📌', color: '#64748B' }

  const isIncome = transaction.type === 'income'

  // Calcola il giorno della settimana e quanti giorni sono passati
  const dateObj = new Date(transaction.date)
  const dayOfWeek = dateObj.toLocaleDateString('it-IT', { weekday: 'long' })
  const daysAgo = Math.floor((new Date() - dateObj) / (1000 * 60 * 60 * 24))

  return (
    <div 
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-md bg-[var(--bg-secondary)] border border-[var(--border)] rounded-3xl p-6 shadow-2xl animate-zoom-in overflow-hidden max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
            <span>📄</span> Dettagli transazione
          </h2>
          <button
            onClick={onClose}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-2xl leading-none transition-colors"
          >
            &times;
          </button>
        </div>

        <div className="space-y-4">
          {/* Categoria & Icona */}
          <div className="flex items-center gap-4 bg-white/5 rounded-xl p-4">
            <div 
              className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
              style={{ backgroundColor: `${catInfo.color}25` }}
            >
              {catInfo.emoji}
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {transaction.category}
              </p>
              <p className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider">
                {isIncome ? 'Entrata' : 'Spesa'}
              </p>
            </div>
          </div>

          {/* Importo */}
          <div className="bg-white/5 rounded-xl p-4 flex justify-between items-center">
            <span className="text-sm text-[var(--text-secondary)]">Importo</span>
            <span className={`text-xl font-black ${isIncome ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
              {isIncome ? '+' : '-'}{fmtNumber(transaction.amount)}
            </span>
          </div>

          {/* Data con giorno della settimana */}
          <div className="bg-white/5 rounded-xl p-4 flex justify-between items-center">
            <span className="text-sm text-[var(--text-secondary)]">Data</span>
            <div className="text-right">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                {dateObj.toLocaleDateString('it-IT', {
                  day: 'numeric', month: 'long', year: 'numeric'
                })}
              </p>
              <p className="text-[10px] text-[var(--text-secondary)]">
                {dayOfWeek} · {daysAgo === 0 ? 'Oggi' : `${daysAgo} giorni fa`}
              </p>
            </div>
          </div>

          {/* Nota */}
          <div className="bg-white/5 rounded-xl p-4">
            <p className="text-sm text-[var(--text-secondary)] mb-1">Nota</p>
            <p className="text-sm text-[var(--text-primary)] font-medium">
              {transaction.note || <span className="italic opacity-50">Nessuna nota</span>}
            </p>
          </div>

          {/* ID Transazione */}
          <div className="bg-white/5 rounded-xl p-4 flex justify-between items-center">
            <span className="text-[10px] text-[var(--text-secondary)]">ID Transazione</span>
            <span className="text-[10px] text-[var(--text-secondary)] font-mono opacity-50">
              {transaction.id.slice(0, 8)}
            </span>
          </div>
        </div>

        {/* Pulsanti azione: Modifica e Chiudi */}
        <div className="flex gap-3 mt-6">
          <button
            onClick={() => {
              if (onEdit) onEdit(transaction)
            }}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium bg-[var(--accent)] text-[var(--bg-primary)] hover:bg-[var(--accent-hover)] transition-colors"
          >
            <span>✏️</span> Modifica
          </button>
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 rounded-full text-sm font-medium bg-white/5 text-[var(--text-primary)] hover:bg-white/10 transition-colors"
          >
            Chiudi
          </button>
        </div>
      </div>
    </div>
  )
}

// ============================================================
// COMPONENTE PRINCIPALE
// ============================================================
function TransactionItem({ transaction, categories, fmtNumber, onUpdate, onDelete }) {
  const [showDetails, setShowDetails] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const menuRef = useRef(null) // Ref per il menu a tendina
  const { updateTransaction, deleteTransaction } = useTransactions()

  const catInfo = 
    categories?.expense?.find(c => c.name === transaction.category) ||
    categories?.income?.find(c => c.name === transaction.category) ||
    { emoji: '📌', color: '#64748B' }

  const isIncome = transaction.type === 'income'

  // Chiudi il menu se si clicca fuori
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showMenu && menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showMenu])

  const handleEdit = () => {
    setShowMenu(false)
    if (onUpdate) {
      onUpdate(transaction)
    }
  }

  const handleEditFromModal = (t) => {
    if (onUpdate) {
      onUpdate(t)
    }
    setShowDetails(false)
  }

  const handleDelete = () => {
    setShowMenu(false)
    if (window.confirm(`Eliminare la transazione "${transaction.category}"?`)) {
      if (onDelete) {
        onDelete(transaction.id)
      } else {
        deleteTransaction(transaction.id)
      }
    }
  }

  return (
    <>
      {/* Riga transazione cliccabile */}
      <div
        onClick={() => setShowDetails(true)}
        className="flex items-center justify-between py-2.5 px-3 rounded-xl hover:bg-white/5 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-sm shrink-0"
            style={{ backgroundColor: `${catInfo.color}25` }}
          >
            <span>{catInfo.emoji}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-[var(--text-primary)] truncate">
              {transaction.category}
            </p>
            <p className="text-[10px] text-[var(--text-secondary)] truncate">
              {transaction.note || transaction.date}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-sm font-semibold ${isIncome ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
            {isIncome ? '+' : '-'}{fmtNumber(transaction.amount)}
          </span>

          {/* Menu a tre puntini */}
          <div className="relative shrink-0">
            <button
              onClick={(e) => {
                e.stopPropagation()
                setShowMenu(!showMenu)
              }}
              className="p-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/10 transition-colors opacity-100"
              aria-label="Azioni transazione"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.75a.75.75 0 110-1.5.75.75 0 010 1.5zM12 12.75a.75.75 0 110-1.5.75.75 0 010 1.5zM12 18.75a.75.75 0 110-1.5.75.75 0 010 1.5z" />
              </svg>
            </button>

            {showMenu && (
              <div
                ref={menuRef}
                className="absolute right-0 top-full mt-1 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl shadow-xl py-1 z-30 min-w-[120px] animate-zoom-in"
              >
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleEdit()
                  }}
                  className="w-full flex items-center gap-2 px-4 py-2 text-xs text-[var(--text-primary)] hover:bg-white/5 transition-colors"
                >
                  <span>✏️</span> Modifica
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleDelete()
                  }}
                  className="w-full flex items-center gap-2 px-4 py-2 text-xs text-[var(--danger)] hover:bg-white/5 transition-colors"
                >
                  <span>🗑️</span> Elimina
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 👇 Modale dei dettagli avvolto in createPortal */}
      {showDetails && createPortal(
        <TransactionDetailsModal
          transaction={transaction}
          categories={categories}
          fmtNumber={fmtNumber}
          onClose={() => setShowDetails(false)}
          onEdit={handleEditFromModal} 
        />,
        document.body
      )}
    </>
  )
}

export default memo(TransactionItem)