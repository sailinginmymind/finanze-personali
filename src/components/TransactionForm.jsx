import { useState, useEffect, useRef } from 'react'
import { useTransactions } from '../context/TransactionContext'
import { useCategories } from '../context/CategoriesContext'
import AmountInput from './AmountInput'

export default function TransactionForm({ transaction, onSave, onClose }) {
  const { addTransaction, updateTransaction } = useTransactions()
  const { categories } = useCategories()

  const isEditing = !!transaction

  const [formData, setFormData] = useState({
    type: 'expense',
    amount: '',
    category: categories.expense[0]?.name || 'Altro',
    date: new Date().toISOString().slice(0, 10),
    note: ''
  })

  const modalRef = useRef(null)

  useEffect(() => {
    if (transaction) {
      setFormData({
        type: transaction.type,
        amount: transaction.amount,
        category: transaction.category,
        date: transaction.date,
        note: transaction.note || ''
      })
    }
  }, [transaction])

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  const currentCategories = formData.type === 'expense' ? categories.expense : categories.income

  const handleSubmit = (e) => {
    e.preventDefault()
    const amount = parseFloat(formData.amount)
    if (!amount || amount <= 0) return

    const transactionData = {
      ...formData,
      amount
    }

    // Se viene passato onSave (dalla pagina), lo usiamo
    if (onSave) {
      onSave(transactionData)
    } else {
      // Fallback diretto (se il componente viene usato da solo)
      if (isEditing) {
        updateTransaction(transaction.id, transactionData)
      } else {
        addTransaction(transactionData)
      }
    }
    // Chiudi il modale (se onSave non lo fa già)
    if (onClose) onClose()
  }

  const handleOverlayClick = (e) => {
    if (modalRef.current && !modalRef.current.contains(e.target)) onClose()
  }

  const handleAmountChange = (value) => {
    setFormData(prev => ({ ...prev, amount: value }))
  }

  const handleAmountEnter = () => {
    handleSubmit(new Event('submit'))
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-2 sm:p-4" onClick={handleOverlayClick}>
      <div
        ref={modalRef}
        className="w-full sm:max-w-md bg-[var(--bg-secondary)]/95 backdrop-blur-2xl border border-[var(--border)] rounded-3xl p-4 sm:p-6 shadow-2xl shadow-black/40 max-h-[90vh] overflow-y-auto overflow-x-hidden animate-zoom-in"
      >
        <div className="flex justify-between items-center mb-4 sm:mb-5">
          <h2 className="text-lg sm:text-xl font-bold bg-gradient-to-r from-[var(--accent)] to-[var(--accent-hover)] bg-clip-text text-transparent">
            {isEditing ? '✏️ Modifica Transazione' : 'Nuova Transazione'}
          </h2>
          <button onClick={onClose} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-2xl leading-none transition" aria-label="Chiudi form transazione">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
          <div className="flex gap-1.5 sm:gap-2 p-1 bg-white/5 rounded-full">
            <button
              type="button"
              onClick={() => setFormData({ ...formData, type: 'expense', category: categories.expense[0]?.name || 'Altro' })}
              className={`flex-1 py-2.5 sm:py-3 rounded-full text-xs sm:text-sm font-medium transition-all ${formData.type === 'expense' ? 'bg-[var(--danger)]/20 text-[var(--danger)] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
              aria-label="Aggiungi spesa"
            >
              💸 Spesa
            </button>
            <button
              type="button"
              onClick={() => setFormData({ ...formData, type: 'income', category: categories.income[0]?.name || 'Altro' })}
              className={`flex-1 py-2.5 sm:py-3 rounded-full text-xs sm:text-sm font-medium transition-all ${formData.type === 'income' ? 'bg-[var(--success)]/20 text-[var(--success)] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
              aria-label="Aggiungi entrata"
            >
              💰 Entrata
            </button>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1 ml-1" htmlFor="transaction-amount">Importo</label>
            <AmountInput
              id="transaction-amount"
              value={formData.amount}
              onChange={handleAmountChange}
              onEnter={handleAmountEnter}
              placeholder="0,00"
              autoFocus={!isEditing}
              className="w-full min-w-0 bg-white/5 border border-[var(--border)] rounded-xl px-3 py-2.5 sm:py-3 text-[var(--text-primary)] text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50 transition-all"
            />
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1 ml-1" htmlFor="transaction-category">Categoria</label>
            <select
              id="transaction-category"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full min-w-0 bg-white/5 border border-[var(--border)] rounded-xl px-2.5 sm:px-3 py-2.5 sm:py-3 text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50 transition-all appearance-none text-sm sm:text-base"
            >
              {currentCategories.map(cat => (
                <option key={cat.name} value={cat.name}>
                  {cat.emoji} {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1 ml-1" htmlFor="transaction-date">Data</label>
            <input
              id="transaction-date"
              type="date" required
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="w-full min-w-0 bg-white/5 border border-[var(--border)] rounded-xl px-2.5 sm:px-3 py-2.5 sm:py-3 text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50 transition-all text-sm sm:text-base"
            />
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1 ml-1" htmlFor="transaction-note">Nota</label>
            <input
              id="transaction-note"
              type="text"
              value={formData.note}
              onChange={(e) => setFormData({ ...formData, note: e.target.value })}
              placeholder="Dettaglio..."
              className="w-full min-w-0 bg-white/5 border border-[var(--border)] rounded-xl px-2.5 sm:px-3 py-2.5 sm:py-3 text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50 transition-all text-sm sm:text-base"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-gradient-to-r from-[var(--accent)] to-[var(--accent-hover)] text-[var(--bg-primary)] font-bold py-2.5 sm:py-3 rounded-full transition-all active:scale-95 shadow-lg shadow-[var(--accent)]/25 text-sm sm:text-base"
          >
            {isEditing ? '💾 Salva modifiche' : 'Salva'}
          </button>
        </form>
      </div>
    </div>
  )
}