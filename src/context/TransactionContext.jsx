import { createContext, useContext, useReducer, useEffect, useState, useMemo, useCallback } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'
import { useData } from './DataProvider'

const TransactionContext = createContext()

function transactionReducer(state, action) {
  switch (action.type) {
    case 'SET_TRANSACTIONS':
      return action.payload
    case 'ADD_TRANSACTION':
      return [action.payload, ...state]
    case 'UPDATE_TRANSACTION':
      return state.map(t => t.id === action.payload.id ? action.payload : t)
    case 'DELETE_TRANSACTION':
      return state.filter(t => t.id !== action.payload)
    default:
      return state
  }
}

// Funzione per interagire con la coda offline in localStorage
const getOfflineQueue = () => {
  try {
    return JSON.parse(localStorage.getItem('offline_queue') || '[]')
  } catch { return [] }
}
const setOfflineQueue = (queue) => {
  localStorage.setItem('offline_queue', JSON.stringify(queue))
}

export function TransactionProvider({ children }) {
  const { user } = useAuth()
  const { data } = useData()
  const [transactions, dispatch] = useReducer(transactionReducer, [])
  const [monthFilter, setMonthFilter] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`
  })
  // Controllo stato online per il flush della coda
  const [isOnline, setIsOnline] = useState(
    typeof window !== 'undefined' ? window.navigator.onLine : true
  )

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  // Quando si torna online, svuota la coda
  useEffect(() => {
    if (isOnline && user) {
      processOfflineQueue()
    }
  }, [isOnline, user])

  const processOfflineQueue = useCallback(async () => {
    const queue = getOfflineQueue()
    if (queue.length === 0) return

    console.log(`🔄 Sincronizzazione di ${queue.length} azioni in sospeso...`)
    const successfulIds = []

    for (const action of queue) {
      const { error } = await supabase.from('transactions').insert([action])
      if (!error) {
        successfulIds.push(action.id)
      } else {
        console.error('Errore sincronizzazione azione:', error)
      }
    }

    // Rimuovi dalla coda quelle inviate con successo
    const remaining = queue.filter(a => !successfulIds.includes(a.id))
    setOfflineQueue(remaining)
    
    if (successfulIds.length > 0) {
      console.log(`✅ Sincronizzate ${successfulIds.length} transazioni.`)
    }
  }, [user])

  // Carica da DataProvider quando disponibile
  useEffect(() => {
    if (user && data?.transactions) {
      dispatch({ type: 'SET_TRANSACTIONS', payload: data.transactions })
    } else if (user && !data) {
      loadTransactions()
    } else {
      dispatch({ type: 'SET_TRANSACTIONS', payload: [] })
    }
  }, [user, data?.transactions])

  const loadTransactions = useCallback(async () => {
    if (!user) return
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user.id)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })
    if (error) {
      console.error('Errore caricamento transazioni:', error)
      return
    }
    dispatch({ type: 'SET_TRANSACTIONS', payload: data })
  }, [user])

  const addTransaction = useCallback(async (t) => {
    if (!user) return
    const newTransaction = {
      id: uuidv4(),
      ...t,
      user_id: user.id,
      amount: parseFloat(t.amount),
      created_at: new Date().toISOString()
    }

    // 1. Aggiorna subito l'UI (Optimistic Update)
    dispatch({ type: 'ADD_TRANSACTION', payload: newTransaction })

    // 2. Prova a salvare su Supabase
    const { error } = await supabase.from('transactions').insert([newTransaction])

    if (error) {
      // 3. Se siamo offline o c'è errore, salva nella coda
      console.warn('⚠️ Transazione aggiunta in coda offline:', newTransaction)
      const currentQueue = getOfflineQueue()
      setOfflineQueue([...currentQueue, newTransaction])
      
      // Se l'errore è di rete, potresti mostrare un toast, ma l'UI è già aggiornata.
    }
    // Se non c'è errore, è già su Supabase! Non serve fare nient'altro.
  }, [user])

  const updateTransaction = useCallback(async (id, updatedData) => {
    if (!user) return
    const updatedTransaction = {
      ...updatedData,
      amount: parseFloat(updatedData.amount)
    }
    const { error } = await supabase
      .from('transactions')
      .update(updatedTransaction)
      .eq('id', id)
    if (error) {
      console.error('Errore aggiornamento transazione (non gestito in coda offline):', error)
      return
    }
    dispatch({ 
      type: 'UPDATE_TRANSACTION', 
      payload: { id, ...updatedTransaction } 
    })
  }, [user])

  const deleteTransaction = useCallback(async (id) => {
    if (!user) return
    const { error } = await supabase.from('transactions').delete().eq('id', id)
    if (error) {
      console.error('Errore eliminazione transazione (non gestito in coda offline):', error)
      return
    }
    dispatch({ type: 'DELETE_TRANSACTION', payload: id })
  }, [user])

  const filteredTransactions = useMemo(() => {
    if (monthFilter === 'all') {
      const currentYear = String(new Date().getFullYear())
      return transactions.filter(t => t.date?.startsWith(currentYear))
    }
    return transactions.filter(t => t.date.startsWith(monthFilter))
  }, [transactions, monthFilter])

  return (
    <TransactionContext.Provider value={{
      transactions,
      filteredTransactions,
      monthFilter,
      setMonthFilter,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      loadTransactions
    }}>
      {children}
    </TransactionContext.Provider>
  )
}

export function useTransactions() {
  const ctx = useContext(TransactionContext)
  if (!ctx) throw new Error('useTransactions must be used within TransactionProvider')
  return ctx
}