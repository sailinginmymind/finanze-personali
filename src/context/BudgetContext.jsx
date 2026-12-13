import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'
import { useData } from './DataProvider'

const BudgetContext = createContext()

export function BudgetProvider({ children }) {
  const { user } = useAuth()
  const { data } = useData()
  const [budgets, setBudgets] = useState({})

  useEffect(() => {
    if (user && data?.budgets) {
      const transformed = {}
      data.budgets.forEach(b => {
        if (Number(b.amount) <= 0) return
        if (!transformed[b.month]) transformed[b.month] = {}
        transformed[b.month][b.category] = b.amount
      })
      setBudgets(transformed)
    } else if (user && !data) {
      loadBudgets()
    } else {
      setBudgets({})
    }
  }, [user, data?.budgets])

  const loadBudgets = async () => {
    if (!user) return
    const { data, error } = await supabase
      .from('budgets')
      .select('*')
      .eq('user_id', user.id)
    if (error) {
      console.error('Errore caricamento budget:', error)
      return
    }
    const transformed = {}
    data.forEach(b => {
      if (Number(b.amount) <= 0) return
      if (!transformed[b.month]) transformed[b.month] = {}
      transformed[b.month][b.category] = b.amount
    })
    setBudgets(transformed)
  }

  const setBudget = async (month, category, amount) => {
    if (!user) return
    const { error } = await supabase.from('budgets').upsert({
      user_id: user.id,
      month,
      category,
      amount: amount || 0
    }, { onConflict: 'user_id, month, category' })
    if (error) {
      console.error('Errore salvataggio budget:', error)
      return
    }
    setBudgets(prev => {
      const newMonth = { ...(prev[month] || {}) }
      if (amount === 0) {
        delete newMonth[category]
      } else {
        newMonth[category] = amount
      }
      if (Object.keys(newMonth).length === 0) {
        const { [month]: _, ...rest } = prev
        return rest
      }
      return { ...prev, [month]: newMonth }
    })
  }

  const getBudget = (month, category) => {
    return budgets[month]?.[category] || 0
  }

  const getMonthBudgets = (month) => {
    return budgets[month] || {}
  }

  return (
    <BudgetContext.Provider value={{ budgets, setBudget, getBudget, getMonthBudgets }}>
      {children}
    </BudgetContext.Provider>
  )
}

export function useBudgets() {
  const context = useContext(BudgetContext)
  if (!context) throw new Error('useBudgets must be used within BudgetProvider')
  return context
}
