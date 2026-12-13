import { createContext, useContext, useState, useEffect } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'
import { useData } from './DataProvider'

const SavingsContext = createContext()

export function SavingsProvider({ children }) {
  const { user } = useAuth()
  const { data } = useData()
  const [goals, setGoals] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user && data?.savings_goals) {
      const parsed = data.savings_goals.map(goal => ({
        ...goal,
        targetAmount: parseFloat(goal.target_amount) || 0,
        savedAmount: parseFloat(goal.saved_amount) || 0,
        monthlyContribution: parseFloat(goal.monthly_contribution) || 0,
      }))
      setGoals(parsed)
      setLoading(false)
    } else if (user && !data) {
      loadGoals()
    } else {
      setGoals([])
      setLoading(false)
    }
  }, [user, data?.savings_goals])

  const loadGoals = async () => {
    if (!user) return
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('savings_goals')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
      if (error) throw error
      const parsedData = data.map(goal => ({
        ...goal,
        targetAmount: parseFloat(goal.target_amount) || 0,
        savedAmount: parseFloat(goal.saved_amount) || 0,
        monthlyContribution: parseFloat(goal.monthly_contribution) || 0,
      }))
      setGoals(parsedData)
    } catch (error) {
      console.error('❌ Errore caricamento obiettivi:', error)
    } finally {
      setLoading(false)
    }
  }

  const addGoal = async (name, targetAmount, deadline, monthlyContribution) => {
    if (!user) return
    const newGoal = {
      id: uuidv4(),
      user_id: user.id,
      name,
      target_amount: parseFloat(targetAmount),
      deadline: deadline || null,
      monthly_contribution: parseFloat(monthlyContribution) || 0,
      saved_amount: 0,
      created_at: new Date().toISOString(),
      created_at_month: new Date().toISOString().slice(0, 7)
    }
    try {
      const { error } = await supabase.from('savings_goals').insert([newGoal])
      if (error) throw error
      const parsedGoal = {
        ...newGoal,
        targetAmount: newGoal.target_amount,
        savedAmount: newGoal.saved_amount,
        monthlyContribution: newGoal.monthly_contribution,
      }
      setGoals(prev => [parsedGoal, ...prev])
    } catch (error) {
      console.error('❌ Errore aggiunta obiettivo:', error)
      throw error
    }
  }

  const updateGoal = async (id, updates) => {
    if (!user) return
    try {
      const { error } = await supabase
        .from('savings_goals')
        .update(updates)
        .eq('id', id)
      if (error) throw error
      setGoals(prev => prev.map(g => {
        if (g.id === id) {
          const updated = { ...g, ...updates }
          return {
            ...updated,
            targetAmount: parseFloat(updated.target_amount) || 0,
            savedAmount: parseFloat(updated.saved_amount) || 0,
            monthlyContribution: parseFloat(updated.monthly_contribution) || 0,
          }
        }
        return g
      }))
    } catch (error) {
      console.error('❌ Errore aggiornamento obiettivo:', error)
    }
  }

  const deleteGoal = async (id) => {
    if (!user) return
    try {
      const { error } = await supabase
        .from('savings_goals')
        .delete()
        .eq('id', id)
      if (error) throw error
      setGoals(prev => prev.filter(g => g.id !== id))
    } catch (error) {
      console.error('❌ Errore eliminazione obiettivo:', error)
    }
  }

  const addSavings = async (id, amount) => {
    if (!user) return
    if (!amount || parseFloat(amount) <= 0) {
      console.warn('⚠️ Importo non valido:', amount)
      return
    }
    const parsedAmount = parseFloat(amount)
    const goal = goals.find(g => g.id === id)
    if (!goal) {
      console.error('❌ Obiettivo non trovato:', id)
      return
    }
    const newSavedAmount = (goal.savedAmount || 0) + parsedAmount
    try {
      const { error } = await supabase
        .from('savings_goals')
        .update({ saved_amount: newSavedAmount })
        .eq('id', id)
      if (error) throw error
      setGoals(prev => prev.map(g => {
        if (g.id === id) {
          return {
            ...g,
            savedAmount: newSavedAmount,
            saved_amount: newSavedAmount,
          }
        }
        return g
      }))
      return true
    } catch (error) {
      console.error('❌ Errore aggiunta risparmio:', error)
      throw error
    }
  }

  return (
    <SavingsContext.Provider value={{
      goals,
      loading,
      addGoal,
      updateGoal,
      deleteGoal,
      addSavings,
      loadGoals,
    }}>
      {children}
    </SavingsContext.Provider>
  )
}

export function useSavings() {
  const context = useContext(SavingsContext)
  if (!context) throw new Error('useSavings must be used within SavingsProvider')
  return context
}