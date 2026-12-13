import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useAuth } from './AuthContext'
import { supabase } from '../lib/supabase'

const DataContext = createContext()

const CACHE_KEY = 'finio_offline_cache'

export function DataProvider({ children }) {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isOfflineMode, setIsOfflineMode] = useState(false)

  // Funzione per caricare i dati (da Supabase o da cache)
  const loadData = useCallback(async () => {
    if (!user) {
      setData(null)
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    let usedOfflineCache = false

    try {
      // 1. Prova a fetchare da Supabase
      const [transactionsRes, categoriesRes, budgetsRes, savingsRes, subscriptionsRes] = await Promise.all([
        supabase.from('transactions').select('*').eq('user_id', user.id),
        supabase.from('categories').select('*').eq('user_id', user.id),
        supabase.from('budgets').select('*').eq('user_id', user.id),
        supabase.from('savings_goals').select('*').eq('user_id', user.id),
        supabase.from('subscriptions').select('*').eq('user_id', user.id),
      ])

      if (transactionsRes.error) throw new Error(transactionsRes.error.message)

      const freshData = {
        transactions: transactionsRes.data || [],
        categories: categoriesRes.data || [],
        budgets: budgetsRes.data || [],
        savings_goals: savingsRes.data || [],
        subscriptions: subscriptionsRes.data || [],
      }

      // 2. Salva i dati freschi nella cache del browser
      localStorage.setItem(CACHE_KEY, JSON.stringify(freshData))
      
      setData(freshData)
      setIsOfflineMode(false)

    } catch (error) {
      console.warn('⚠️ Errore di rete (modalità offline attivata):', error.message)
      
      // 3. Se Supabase fallisce, prova a leggere la cache locale
      const cachedData = localStorage.getItem(CACHE_KEY)
      if (cachedData) {
        const parsedCache = JSON.parse(cachedData)
        setData(parsedCache)
        setIsOfflineMode(true)
      } else {
        // Se non c'è cache, resetta i dati
        setData({ transactions: [], categories: [], budgets: [], savings_goals: [], subscriptions: [] })
        setIsOfflineMode(false)
      }
    } finally {
      setIsLoading(false)
    }
  }, [user])

  // Effettua il caricamento iniziale e ricarica se l'utente cambia
  useEffect(() => {
    loadData()
  }, [loadData])

  // Esponi una funzione per ricaricare manualmente (utile per il banner)
  const refreshData = async () => {
    await loadData()
  }

  return (
    <DataContext.Provider value={{ data, isLoading, isOfflineMode, refreshData }}>
      {children}
    </DataContext.Provider>
  )
}

export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used within DataProvider')
  return ctx
}