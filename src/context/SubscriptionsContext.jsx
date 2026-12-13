import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'
import { useData } from './DataProvider'

const SubscriptionsContext = createContext()

export const PRESET_SUBSCRIPTIONS = [
  { name: 'Netflix', icon: '🎬', color: '#E50914', defaultAmount: 12.99 },
  { name: 'Spotify', icon: '🎵', color: '#1DB954', defaultAmount: 9.99 },
  { name: 'Amazon Prime', icon: '📦', color: '#FF9900', defaultAmount: 4.99 },
  { name: 'Disney+', icon: '📺', color: '#113CCF', defaultAmount: 8.99 },
  { name: 'Apple Music', icon: '🍎', color: '#FA233B', defaultAmount: 9.99 },
  { name: 'YouTube Premium', icon: '▶️', color: '#FF0000', defaultAmount: 11.99 },
  { name: 'DAZN', icon: '⚽', color: '#0066FF', defaultAmount: 29.99 },
  { name: 'Sky', icon: '📡', color: '#0055A4', defaultAmount: 19.99 },
  { name: 'Auto', icon: '🚗', color: '#4A4A4A', defaultAmount: 0 },
  { name: 'Palestra', icon: '💪', color: '#FF6B00', defaultAmount: 0 },
  { name: 'Assicurazione', icon: '🛡️', color: '#2E7D32', defaultAmount: 0 },
  { name: 'Telefono', icon: '📱', color: '#0077B6', defaultAmount: 0 },
  { name: 'Internet', icon: '📶', color: '#6A1B9A', defaultAmount: 0 },
  { name: 'Altro', icon: '🏷️', color: '#607D8B', defaultAmount: 0 },
]

export function SubscriptionsProvider({ children }) {
  const { user } = useAuth()
  const { data } = useData()
  const [subscriptions, setSubscriptions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user && data?.subscriptions) {
      setSubscriptions(data.subscriptions)
      setLoading(false)
    } else if (user && !data) {
      loadSubscriptions()
    } else {
      setSubscriptions([])
      setLoading(false)
    }
  }, [user, data?.subscriptions])

  const loadSubscriptions = async () => {
    if (!user) return
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .order('next_billing_day', { ascending: true })
      if (error) throw error
      setSubscriptions(data)
    } catch (error) {
      console.error('❌ Errore caricamento abbonamenti:', error)
    } finally {
      setLoading(false)
    }
  }

  const addSubscription = async (subscription) => {
    if (!user) return
    const newSubscription = {
      id: uuidv4(),
      user_id: user.id,
      name: subscription.name,
      icon: subscription.icon || '🏷️',
      color: subscription.color || '#607D8B',
      amount: parseFloat(subscription.amount) || 0,
      next_billing_day: parseInt(subscription.next_billing_day) || 1,
      is_active: true,
      created_at: new Date().toISOString()
    }
    try {
      const { error } = await supabase
        .from('subscriptions')
        .insert([newSubscription])
      if (error) throw error
      setSubscriptions(prev => [...prev, newSubscription])
      return newSubscription
    } catch (error) {
      console.error('❌ Errore aggiunta abbonamento:', error)
      throw error
    }
  }

  const updateSubscription = async (id, updates) => {
    if (!user) return
    try {
      const { error } = await supabase
        .from('subscriptions')
        .update(updates)
        .eq('id', id)
      if (error) throw error
      setSubscriptions(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s))
    } catch (error) {
      console.error('❌ Errore aggiornamento abbonamento:', error)
    }
  }

  const deleteSubscription = async (id) => {
    if (!user) return
    try {
      const { error } = await supabase
        .from('subscriptions')
        .delete()
        .eq('id', id)
      if (error) throw error
      setSubscriptions(prev => prev.filter(s => s.id !== id))
    } catch (error) {
      console.error('❌ Errore eliminazione abbonamento:', error)
    }
  }

  const toggleSubscription = async (id) => {
    const sub = subscriptions.find(s => s.id === id)
    if (!sub) return
    await updateSubscription(id, { is_active: !sub.is_active })
  }

  return (
    <SubscriptionsContext.Provider value={{
      subscriptions,
      loading,
      addSubscription,
      updateSubscription,
      deleteSubscription,
      toggleSubscription,
      loadSubscriptions,
      PRESET_SUBSCRIPTIONS
    }}>
      {children}
    </SubscriptionsContext.Provider>
  )
}

export function useSubscriptions() {
  const context = useContext(SubscriptionsContext)
  if (!context) throw new Error('useSubscriptions must be used within SubscriptionsProvider')
  return context
}