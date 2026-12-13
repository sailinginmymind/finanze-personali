import { createContext, useContext, useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'
import { useData } from './DataProvider'

const CategoriesContext = createContext()

const DEFAULT_CATEGORIES = {
  expense: [
    { name: 'Cibo', color: '#F59E0B', emoji: '🍔' },
    { name: 'Trasporti', color: '#3B82F6', emoji: '🚗' },
    { name: 'Casa', color: '#8B5CF6', emoji: '🏠' },
    { name: 'Salute', color: '#EC4899', emoji: '💊' },
    { name: 'Intrattenimento', color: '#10B981', emoji: '🎬' },
    { name: 'Altro', color: '#EF4444', emoji: '📦' }
  ],
  income: [
    { name: 'Stipendio', color: '#10B981', emoji: '💼' },
    { name: 'Freelance', color: '#3B82F6', emoji: '💻' },
    { name: 'Regalo', color: '#F59E0B', emoji: '🎁' },
    { name: 'Investimenti', color: '#8B5CF6', emoji: '📈' },
    { name: 'Altro', color: '#06B6D4', emoji: '💰' }
  ]
}

function groupCategories(data) {
  const result = { expense: [], income: [] }
  data.forEach(cat => {
    if (cat.type === 'expense') result.expense.push({ name: cat.name, color: cat.color, emoji: cat.emoji })
    else if (cat.type === 'income') result.income.push({ name: cat.name, color: cat.color, emoji: cat.emoji })
  })
  return result
}

export function CategoriesProvider({ children }) {
  const { user } = useAuth()
  const { data } = useData()
  const [categories, setCategories] = useState({ expense: [], income: [] })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user && data?.categories) {
      const grouped = groupCategories(data.categories)
      setCategories(grouped)
      setLoading(false)
    } else if (user && !data) {
      loadCategories()
    } else {
      setCategories({ expense: [], income: [] })
      setLoading(false)
    }
  }, [user, data?.categories])

  const loadCategories = async () => {
    if (!user) return
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('user_id', user.id)
    if (error) {
      console.error('Errore caricamento categorie:', error)
      setCategories(JSON.parse(JSON.stringify(DEFAULT_CATEGORIES)))
      setLoading(false)
      return
    }
    if (data.length === 0) {
      const defaults = [...DEFAULT_CATEGORIES.expense, ...DEFAULT_CATEGORIES.income].map(c => ({
        id: crypto.randomUUID(),
        user_id: user.id,
        type: DEFAULT_CATEGORIES.expense.includes(c) ? 'expense' : 'income',
        name: c.name,
        color: c.color,
        emoji: c.emoji
      }))
      const { error: insertError } = await supabase.from('categories').insert(defaults)
      if (insertError) {
        console.error('Errore inserimento categorie default:', insertError)
        setCategories(JSON.parse(JSON.stringify(DEFAULT_CATEGORIES)))
        setLoading(false)
        return
      }
      setCategories(JSON.parse(JSON.stringify(DEFAULT_CATEGORIES)))
    } else {
      setCategories(groupCategories(data))
    }
    setLoading(false)
  }

  const addCategory = async (type, name, color = '#64748B', emoji = '📌') => {
    if (!user) return
    const newCat = { id: crypto.randomUUID(), user_id: user.id, type, name, color, emoji }
    const { error } = await supabase.from('categories').insert([newCat])
    if (error) { console.error('Errore aggiunta categoria:', error); return }
    setCategories(prev => ({ ...prev, [type]: [...prev[type], { name, color, emoji }] }))
  }

  const removeCategory = async (type, name) => {
    if (!user) return
    const { error } = await supabase.from('categories').delete().eq('user_id', user.id).eq('type', type).eq('name', name)
    if (error) { console.error('Errore eliminazione categoria:', error); return }
    setCategories(prev => ({ ...prev, [type]: prev[type].filter(c => c.name !== name) }))
  }

  const updateCategory = async (type, oldName, newCat) => {
    if (!user) return
    const { error } = await supabase.from('categories')
      .update({ name: newCat.name, color: newCat.color, emoji: newCat.emoji })
      .eq('user_id', user.id).eq('type', type).eq('name', oldName)
    if (error) { console.error('Errore aggiornamento categoria:', error); return }
    setCategories(prev => ({
      ...prev,
      [type]: prev[type].map(c => c.name === oldName ? { ...newCat } : c)
    }))
  }

  const renameCategory = async (type, oldName, newName) => {
    if (!user) return
    const { error } = await supabase.from('categories')
      .update({ name: newName })
      .eq('user_id', user.id).eq('type', type).eq('name', oldName)
    if (error) { console.error('Errore rinomina categoria:', error); return }
    setCategories(prev => ({
      ...prev,
      [type]: prev[type].map(c => c.name === oldName ? { ...c, name: newName } : c)
    }))
  }

  return (
    <CategoriesContext.Provider value={{ categories, addCategory, removeCategory, updateCategory, renameCategory, loading }}>
      {children}
    </CategoriesContext.Provider>
  )
}

export function useCategories() {
  const ctx = useContext(CategoriesContext)
  if (!ctx) throw new Error('useCategories must be used within CategoriesProvider')
  return ctx
}