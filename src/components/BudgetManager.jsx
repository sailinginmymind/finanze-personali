import { useState, useEffect, useRef } from 'react'
import { useCategories } from '../context/CategoriesContext'
import { useBudgets } from '../context/BudgetContext'
import { formatNumber } from '../utils/format'
import { parseFormattedNumber, formatInputValue, sanitizeInputValue } from '../utils/inputFormat'

export default function BudgetManager({ onClose, month }) {
  const { categories } = useCategories()
  const { getMonthBudgets, setBudget } = useBudgets()
  const [inputValues, setInputValues] = useState({})
  const modalRef = useRef(null)

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  useEffect(() => {
    const rawBudgets = getMonthBudgets(month)
    const formatted = {}
    Object.entries(rawBudgets).forEach(([cat, amount]) => {
      formatted[cat] = formatInputValue(amount)
    })
    setInputValues(formatted)
  }, [month, getMonthBudgets])

  const handleChange = (category, rawValue) => {
    const clean = sanitizeInputValue(rawValue)
    setInputValues(prev => ({ ...prev, [category]: clean }))
  }

  const handleBlur = (category) => {
    const raw = inputValues[category] || ''
    if (raw === '') {
      setInputValues(prev => ({ ...prev, [category]: '' }))
      return
    }
    const num = parseFormattedNumber(raw)
    if (num > 0) {
      const formatted = formatNumber(num)
      setInputValues(prev => ({ ...prev, [category]: formatted }))
    } else {
      setInputValues(prev => ({ ...prev, [category]: '' }))
    }
  }

  const handleSave = () => {
    const numericBudgets = {}
    Object.entries(inputValues).forEach(([cat, value]) => {
      numericBudgets[cat] = value === '' ? 0 : parseFormattedNumber(value)
    })

    Object.entries(numericBudgets).forEach(([cat, amount]) => {
      setBudget(month, cat, amount)
    })
    onClose()
  }

  const handleOverlayClick = (e) => {
    if (modalRef.current && !modalRef.current.contains(e.target)) onClose()
  }

  const expenseCategories = categories.expense

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4" onClick={handleOverlayClick}>
      <div ref={modalRef} className="w-full sm:max-w-md bg-[var(--bg-secondary)] border border-[var(--border)] rounded-3xl p-6 shadow-2xl max-h-[85vh] overflow-y-auto animate-zoom-in">
        
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">Budget Mensile</h2>
          <button onClick={onClose} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-2xl leading-none">&times;</button>
        </div>
        
        <p className="text-xs text-[var(--text-secondary)] mb-4">
          Imposta un limite di spesa per ogni categoria per {new Date(month + '-01').toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })}
        </p>
        
        <div className="space-y-3">
          {expenseCategories.map(cat => (
            <div key={cat.name} className="flex items-center gap-3 bg-white/5 rounded-xl px-3 py-2 hover:bg-white/10 transition-colors">
              <span className="text-lg">{cat.emoji}</span>
              <span className="flex-1 text-sm text-[var(--text-primary)]">{cat.name}</span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={inputValues[cat.name] || ''}
                onChange={(e) => handleChange(cat.name, e.target.value)}
                onBlur={() => handleBlur(cat.name)}
                className="w-28 bg-white/5 border border-[var(--border)] rounded-lg px-3 py-1.5 text-sm text-[var(--text-primary)] text-right focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
              />
            </div>
          ))}
        </div>
        
        <div className="flex gap-3 mt-6">
          <button 
            onClick={onClose} 
            className="flex-1 px-4 py-2 rounded-full text-sm font-medium bg-white/5 text-[var(--text-primary)] hover:bg-white/10 transition-colors"
          >
            Annulla
          </button>
          <button 
            onClick={handleSave} 
            className="flex-1 px-4 py-2 rounded-full text-sm font-medium bg-[var(--accent)] text-[var(--bg-primary)] hover:bg-[var(--accent-hover)] transition-colors"
          >
            Salva Budget
          </button>
        </div>
      </div>
    </div>
  )
}