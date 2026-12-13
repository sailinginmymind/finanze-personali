import { useState, useMemo, useEffect, lazy, Suspense, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTransactions } from '../context/TransactionContext'
import { useCategories } from '../context/CategoriesContext'
import { useAuth } from '../context/AuthContext'
import { usePrivacy } from '../context/PrivacyContext'
import { useTheme } from '../context/ThemeContext'
import { seedDataSupabase } from '../utils/seedData'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import CategoryManager from '../components/CategoryManager'
import BudgetManagerModal from '../components/BudgetManagerModal'
import FeedbackModal from '../components/FeedbackModal'
import ChangePasswordModal from '../components/ChangePasswordModal'
import PricingModal from '../components/PricingModal'
import { useInstallPrompt } from '../hooks/useInstallPrompt' // 👈 Import del nuovo hook

const ExportModal = lazy(() => import('../components/ExportModal'))

export default function ProfilePage() {
  const { user, signOut } = useAuth()
  const { transactions, loadTransactions } = useTransactions()
  const { categories } = useCategories()
  const { isPrivacyEnabled, togglePrivacy } = usePrivacy()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()

  const [showCategories, setShowCategories] = useState(false)
  const [showBudgetModal, setShowBudgetModal] = useState(false)
  const [showExportModal, setShowExportModal] = useState(false)
  const [showFeedbackModal, setShowFeedbackModal] = useState(false)
  const [showEditProfile, setShowEditProfile] = useState(false)
  const [editName, setEditName] = useState('')
  const [editLoading, setEditLoading] = useState(false)
  const [editError, setEditError] = useState('')
  const [showChangePassword, setShowChangePassword] = useState(false)

  const [showStats, setShowStats] = useState(false)
  const [lastSignInDate, setLastSignInDate] = useState(null)
  
  const [showPricing, setShowPricing] = useState(false)

  const editModalRef = useRef(null)
  const fileInputRef = useRef(null)

  // ============================================================
  // 🆕 INSTALLAZIONE PWA E CONDIVISIONE
  // ============================================================
  const { canInstall, triggerInstall } = useInstallPrompt()

  const handleShareOrCopy = async () => {
    const shareUrl = window.location.origin + import.meta.env.BASE_URL
    const shareText = 'Scarica Fin.Io e inizia a gestire le tue finanze! 🚀'

    // 1. Prova a usare la Web Share API (Mobile)
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Fin.Io - Gestione Finanze',
          text: shareText,
          url: shareUrl,
        })
        toast.success('✨ Condiviso con successo!')
        return
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Errore condivisione:', error)
        }
        // Se l'utente ha annullato, non mostrare toast di errore
        return
      }
    }

    // 2. Fallback per Desktop: copia negli appunti
    try {
      await navigator.clipboard.writeText(shareText + '\n' + shareUrl)
      toast.success('📋 Link copiato negli appunti! Condividilo con i tuoi amici.')
    } catch (err) {
      // 3. Fallback estremo: prompt manuale
      prompt('Copia questo link per invitare i tuoi amici:', shareUrl)
    }
  }

  // ... (Tutte le tue variabili e useMemo esistenti rimangono uguali) ...
  const displayName = useMemo(() => {
    return user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Utente'
  }, [user])

  const initials = useMemo(() => {
    if (!displayName) return '?'
    const parts = displayName.trim().split(' ')
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase()
    }
    return displayName.slice(0, 2).toUpperCase()
  }, [displayName])

  const createdAt = useMemo(() => {
    if (!user?.created_at) return null
    return new Date(user.created_at).toLocaleDateString('it-IT', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
  }, [user])

  const lastSignIn = useMemo(() => {
    const date = lastSignInDate || user?.last_sign_in_at
    if (!date) return 'Mai'
    return new Date(date).toLocaleString('it-IT', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    })
  }, [lastSignInDate, user?.last_sign_in_at])

  const isEmailConfirmed = user?.email_confirmed_at !== null

  const totalTransactions = transactions.length
  const totalCategories = categories.expense.length + categories.income.length
  const totalIncome = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const totalExpense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)

  // ============================================================
  // FUNZIONI DATI (esportazione, importazione, reset, seed)
  // ============================================================
  const exportJSON = () => {
    const data = { transactions, categories }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `finanze_backup_${new Date().toISOString().slice(0,10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('📦 Backup JSON creato con successo!')
  }

  const importJSON = () => {
    fileInputRef.current?.click()
  }

  const handleFileImport = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    const loadingToast = toast.loading('⏳ Caricamento del file...')

    try {
      const text = await file.text()
      const data = JSON.parse(text)

      if (!data.transactions || !data.categories) {
        toast.dismiss(loadingToast)
        toast.error('❌ File non valido: mancano "transactions" o "categories".')
        return
      }

      if (!Array.isArray(data.transactions) || !Array.isArray(data.categories)) {
        toast.dismiss(loadingToast)
        toast.error('❌ File non valido: "transactions" e "categories" devono essere array.')
        return
      }

      const confirmMessage = 
        `⚠️ ATTENZIONE: Questa operazione sovrascriverà TUTTI i tuoi dati attuali.\n\n` +
        `📊 Dati da importare:\n` +
        `• ${data.transactions.length} transazioni\n` +
        `• ${data.categories.length} categorie\n\n` +
        `Sei sicuro di voler procedere?`

      if (!window.confirm(confirmMessage)) {
        toast.dismiss(loadingToast)
        return
      }

      await supabase.from('transactions').delete().eq('user_id', user.id)
      await supabase.from('categories').delete().eq('user_id', user.id)
      await supabase.from('budgets').delete().eq('user_id', user.id)
      await supabase.from('savings_goals').delete().eq('user_id', user.id)
      await supabase.from('subscriptions').delete().eq('user_id', user.id)

      const categoriesToInsert = data.categories.map(cat => ({
        id: crypto.randomUUID(),
        user_id: user.id,
        type: cat.type || 'expense',
        name: cat.name,
        color: cat.color || '#64748B',
        emoji: cat.emoji || '📌',
        created_at: new Date().toISOString()
      }))

      const transactionsToInsert = data.transactions.map(t => ({
        id: crypto.randomUUID(),
        user_id: user.id,
        type: t.type || 'expense',
        amount: parseFloat(t.amount) || 0,
        category: t.category || 'Altro',
        date: t.date || new Date().toISOString().slice(0,10),
        note: t.note || '',
        created_at: new Date().toISOString()
      }))

      const { error: catError } = await supabase
        .from('categories')
        .insert(categoriesToInsert)

      if (catError) throw new Error(`Errore import categorie: ${catError.message}`)

      const { error: transError } = await supabase
        .from('transactions')
        .insert(transactionsToInsert)

      if (transError) throw new Error(`Errore import transazioni: ${transError.message}`)

      await loadTransactions()
      window.location.reload()

      toast.dismiss(loadingToast)
      toast.success(
        `✅ Import completato con successo!\n\n` +
        `📥 ${transactionsToInsert.length} transazioni importate\n` +
        `📂 ${categoriesToInsert.length} categorie importate`,
        { duration: 5000 }
      )

    } catch (error) {
      console.error('Errore import:', error)
      toast.dismiss(loadingToast)
      toast.error(`❌ Errore durante l'import:\n${error.message}`)
    }

    event.target.value = ''
  }

  const resetData = async () => {
    const confirmMessage = 
      `🗑️ ATTENZIONE: Questa azione è IRREVERSIBILE!\n\n` +
      `Cancellerai PER SEMPRE:\n` +
      `• ${transactions.length} transazioni\n` +
      `• ${categories.expense.length + categories.income.length} categorie\n` +
      `• Tutti i budget salvati\n` +
      `• Tutti gli obiettivi di risparmio\n` +
      `• Tutti gli abbonamenti\n\n` +
      `Sei assolutamente sicuro di voler continuare?`

    if (!window.confirm(confirmMessage)) return

    if (!window.confirm('⚠️ ULTIMA CHANCE: Vuoi davvero cancellare TUTTI i dati?')) return

    const loadingToast = toast.loading('⏳ Eliminazione dati in corso...')

    try {
      await supabase.from('transactions').delete().eq('user_id', user.id)
      await supabase.from('categories').delete().eq('user_id', user.id)
      await supabase.from('budgets').delete().eq('user_id', user.id)
      await supabase.from('savings_goals').delete().eq('user_id', user.id)
      await supabase.from('subscriptions').delete().eq('user_id', user.id)
      
      await loadTransactions()
      toast.dismiss(loadingToast)
      toast.success('🗑️ Tutti i dati sono stati cancellati con successo!')
      window.location.reload()
    } catch (error) {
      toast.dismiss(loadingToast)
      toast.error(`❌ Errore durante la cancellazione: ${error.message}`)
    }
  }

  const handleSeed = async () => {
    if (transactions.length > 0) {
      const confirmMessage = 
        `📥 ATTENZIONE: I dati demo SOSTITUIRANNO i tuoi dati attuali.\n\n` +
        `Hai attualmente ${transactions.length} transazioni.\n\n` +
        `Sei sicuro di voler procedere?`

      if (!window.confirm(confirmMessage)) return
    }

    const loadingToast = toast.loading('⏳ Importazione dati demo...')

    try {
      await supabase.from('transactions').delete().eq('user_id', user.id)
      await seedDataSupabase(user.id)
      await loadTransactions()
      toast.dismiss(loadingToast)
      toast.success('📥 Dati demo importati con successo!')
      window.location.reload()
    } catch (error) {
      toast.dismiss(loadingToast)
      toast.error(`❌ Errore durante l'import dei dati demo: ${error.message}`)
    }
  }

  // ============================================================
  // MODIFICA PROFILO
  // ============================================================
  const openEditProfile = () => {
    setEditName(user?.user_metadata?.full_name || '')
    setEditError('')
    setShowEditProfile(true)
  }

  const handleUpdateProfile = async (e) => {
    e.preventDefault()
    setEditLoading(true)
    setEditError('')

    try {
      const { error } = await supabase.auth.updateUser({
        data: { full_name: editName.trim() }
      })

      if (error) throw error

      const { data: { user: updatedUser } } = await supabase.auth.getUser()
      if (updatedUser) {
        toast.success('✅ Profilo aggiornato con successo!')
        window.location.reload()
      }
      setShowEditProfile(false)
    } catch (err) {
      setEditError(err.message)
    } finally {
      setEditLoading(false)
    }
  }

  // ============================================================
  // AGGIORNA L'ULTIMO ACCESSO
  // ============================================================
  useEffect(() => {
    const fetchLastSignIn = async () => {
      if (!user) return
      try {
        if (!navigator.onLine) {
          setLastSignInDate(null)
          return
        }
        const { data: { user: freshUser } } = await supabase.auth.getUser()
        if (freshUser?.last_sign_in_at) {
          setLastSignInDate(freshUser.last_sign_in_at)
        }
      } catch (error) {
        console.debug('Impossibile recuperare ultimo accesso (modalità offline)')
      }
    }
    fetchLastSignIn()
  }, [user])

  const handleEditOverlayClick = (e) => {
    if (editModalRef.current && !editModalRef.current.contains(e.target)) {
      setShowEditProfile(false)
    }
  }

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="space-y-6">
      {/* 1. CARD PROFILO */}
      <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-5 shadow-lg">
        <div className="flex flex-col items-center text-center">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[var(--accent)] to-[var(--accent-hover)] flex items-center justify-center text-3xl font-bold text-[var(--bg-primary)] shadow-lg shadow-[var(--accent)]/30">
            {initials}
          </div>

          <h3 className="text-lg font-bold text-[var(--text-primary)] mt-3">{displayName}</h3>

          <div className="flex items-center justify-center gap-2 mt-0.5">
            <p className="text-sm text-[var(--text-secondary)]">{user?.email}</p>
            {isEmailConfirmed ? (
              <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[var(--success)] bg-[var(--success)]/20 px-1.5 py-0.5 rounded-full">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-2.5 h-2.5" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
                Verificato
              </span>
            ) : (
              <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[var(--danger)] bg-[var(--danger)]/20 px-1.5 py-0.5 rounded-full">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-2.5 h-2.5" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                </svg>
                Non verificato
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] text-[var(--text-secondary)] mt-1">
            <span className="flex items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3 h-3 opacity-60" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
              </svg>
              {createdAt}
            </span>
            <span className="flex items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3 h-3 opacity-60" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
              </svg>
              Ultimo accesso: {lastSignIn}
            </span>
          </div>

          {/* Pulsanti azione */}
          <div className="flex items-center justify-center gap-3 mt-3 w-full flex-wrap">
            <button
              onClick={() => setShowPricing(true)}
              className="inline-flex items-center gap-1.5 text-[10px] font-medium text-[var(--success)] bg-[var(--success)]/20 px-3 py-1.5 rounded-full hover:bg-[var(--success)]/30 transition-colors cursor-pointer group"
              aria-label="Visualizza piani di abbonamento"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--success)] animate-pulse" />
              Piano Free
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3 opacity-50 group-hover:opacity-100 transition-opacity" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </button>

            <button
              onClick={openEditProfile}
              className="inline-flex items-center gap-1.5 text-[10px] font-medium text-[var(--accent)] bg-[var(--accent)]/10 hover:bg-[var(--accent)]/20 px-3 py-1.5 rounded-full transition-colors border border-[var(--accent)]/20"
              aria-label="Modifica profilo"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
              </svg>
              Modifica profilo
            </button>

            {/* 👇 PULSANTE INSTALLA APP (Mostrato solo se disponibile) */}
            {canInstall && (
              <button
                onClick={triggerInstall}
                className="inline-flex items-center gap-1.5 text-[10px] font-medium text-[var(--accent)] bg-[var(--accent)]/10 hover:bg-[var(--accent)]/20 px-3 py-1.5 rounded-full transition-colors border border-[var(--accent)]/20"
                aria-label="Installa l'app sul dispositivo"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                </svg>
                Installa App
              </button>
            )}
          </div>

          {/* Tasto Mostra statistiche */}
          <button
            onClick={() => setShowStats(!showStats)}
            className="flex items-center justify-center gap-2 mt-3 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors group w-full py-1.5 rounded-lg hover:bg-white/5"
            aria-label={showStats ? 'Nascondi statistiche' : 'Mostra statistiche'}
          >
            <span className="font-medium">
              {showStats ? 'Nascondi statistiche' : 'Mostra statistiche'}
            </span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className={`w-4 h-4 transition-transform duration-300 ${
                showStats ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
            </svg>
          </button>

          {/* Statistiche */}
          <div className={`w-full overflow-hidden transition-all duration-300 ${showStats ? 'max-h-[400px] opacity-100' : 'max-h-0 opacity-0'}`}>
            <div className="w-full h-px bg-[var(--border)] my-3" />
            <div className="grid grid-cols-2 gap-3 w-full">
              <div className="bg-white/5 rounded-xl p-3">
                <p className="text-[10px] text-[var(--text-secondary)]">Transazioni</p>
                <p className="text-lg font-bold text-[var(--text-primary)]">{totalTransactions}</p>
              </div>
              <div className="bg-white/5 rounded-xl p-3">
                <p className="text-[10px] text-[var(--text-secondary)]">Categorie</p>
                <p className="text-lg font-bold text-[var(--text-primary)]">{totalCategories}</p>
              </div>
              <div className="bg-white/5 rounded-xl p-3">
                <p className="text-[10px] text-[var(--text-secondary)]">Entrate</p>
                <p className="text-lg font-bold text-[var(--success)]">
                  {isPrivacyEnabled ? '***' : `€ ${totalIncome.toFixed(2)}`}
                </p>
              </div>
              <div className="bg-white/5 rounded-xl p-3">
                <p className="text-[10px] text-[var(--text-secondary)]">Spese</p>
                <p className="text-lg font-bold text-[var(--danger)]">
                  {isPrivacyEnabled ? '***' : `€ ${totalExpense.toFixed(2)}`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. GESTIONE FINANZE */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-sm font-semibold text-[var(--text-secondary)] uppercase tracking-wider">Gestione</span>
          <div className="flex-1 h-px bg-[var(--border)]" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div onClick={() => setShowBudgetModal(true)} className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 shadow-lg cursor-pointer hover:bg-white/5 transition-all active:scale-[0.98] group">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[var(--text-primary)] text-sm flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-[var(--accent)]/20 flex items-center justify-center text-base group-hover:bg-[var(--accent)]/30 transition-colors" aria-hidden="true">💰</span>
                Gestione Budget
              </span>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-[var(--text-secondary)] opacity-50 group-hover:opacity-100 transition-opacity" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </div>
          </div>
          <div onClick={() => setShowCategories(true)} className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 shadow-lg cursor-pointer hover:bg-white/5 transition-all active:scale-[0.98] group">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[var(--text-primary)] text-sm flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-[var(--accent)]/20 flex items-center justify-center text-base group-hover:bg-[var(--accent)]/30 transition-colors" aria-hidden="true">📂</span>
                Gestione categorie
              </span>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-[var(--text-secondary)] opacity-50 group-hover:opacity-100 transition-opacity" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* 3. DATI E ESPORTAZIONE */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-sm font-semibold text-[var(--text-secondary)] uppercase tracking-wider">Dati</span>
          <div className="flex-1 h-px bg-[var(--border)]" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div onClick={() => setShowExportModal(true)} className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 shadow-lg cursor-pointer hover:bg-white/5 transition-all active:scale-[0.98] group">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[var(--text-primary)] text-sm flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-blue-500/20 flex items-center justify-center text-base group-hover:bg-blue-500/30 transition-colors" aria-hidden="true">📤</span>
                Esporta CSV/PDF
              </span>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-[var(--text-secondary)] opacity-50 group-hover:opacity-100 transition-opacity" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            <div onClick={exportJSON} className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 shadow-lg cursor-pointer hover:bg-white/5 transition-all active:scale-[0.98] group">
              <div className="flex items-center justify-between">
                <span className="font-medium text-[var(--text-primary)] text-sm flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-purple-500/20 flex items-center justify-center text-base group-hover:bg-purple-500/30 transition-colors" aria-hidden="true">📦</span>
                  Backup JSON
                </span>
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-[var(--text-secondary)] opacity-50 group-hover:opacity-100 transition-opacity" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                </svg>
              </div>
            </div>
            
            <div onClick={importJSON} className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 shadow-lg cursor-pointer hover:bg-white/5 transition-all active:scale-[0.98] group">
              <div className="flex items-center justify-between">
                <span className="font-medium text-[var(--text-primary)] text-sm flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-emerald-500/20 flex items-center justify-center text-base group-hover:bg-emerald-500/30 transition-colors" aria-hidden="true">📥</span>
                  Importa JSON
                </span>
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-[var(--text-secondary)] opacity-50 group-hover:opacity-100 transition-opacity" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                </svg>
              </div>
            </div>
          </div>

          <div onClick={handleSeed} className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 shadow-lg cursor-pointer hover:bg-white/5 transition-all active:scale-[0.98] group">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[var(--text-primary)] text-sm flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-green-500/20 flex items-center justify-center text-base group-hover:bg-green-500/30 transition-colors" aria-hidden="true">📥</span>
                Importa demo
              </span>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-[var(--text-secondary)] opacity-50 group-hover:opacity-100 transition-opacity" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </div>
          </div>
          <div onClick={resetData} className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 shadow-lg cursor-pointer hover:bg-white/5 transition-all active:scale-[0.98] group">
            <div className="flex items-center justify-between">
              <span className="font-medium text-sm flex items-center gap-3 text-[var(--danger)]">
                <span className="w-9 h-9 rounded-xl bg-[var(--danger)]/20 flex items-center justify-center text-base group-hover:bg-[var(--danger)]/30 transition-colors" aria-hidden="true">🗑️</span>
                Cancella tutti i dati
              </span>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-[var(--danger)] opacity-50 group-hover:opacity-100 transition-opacity" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </div>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          className="hidden"
          onChange={handleFileImport}
        />
      </div>

      {/* 4. PREFERENZE + CONDIVISIONE */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-sm font-semibold text-[var(--text-secondary)] uppercase tracking-wider">Preferenze</span>
          <div className="flex-1 h-px bg-[var(--border)]" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[var(--text-primary)] text-sm flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-amber-500/20 flex items-center justify-center text-base" aria-hidden="true">
                  {theme === 'dark' ? '🌙' : '☀️'}
                </span>
                Tema {theme === 'dark' ? 'Scuro' : 'Chiaro'}
              </span>
              <button
                onClick={toggleTheme}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0 ${
                  theme === 'dark' ? 'bg-[var(--accent)]' : 'bg-[var(--border)]'
                }`}
                aria-label={theme === 'dark' ? 'Passa al tema chiaro' : 'Passa al tema scuro'}
                role="switch"
                aria-checked={theme === 'dark'}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${theme === 'dark' ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>
          </div>
          <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[var(--text-primary)] text-sm flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-emerald-500/20 flex items-center justify-center text-base" aria-hidden="true">🔒</span>
                Privacy
              </span>
              <button
                onClick={togglePrivacy}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0 ${
                  isPrivacyEnabled ? 'bg-[var(--accent)]' : 'bg-[var(--border)]'
                }`}
                aria-label={isPrivacyEnabled ? 'Disabilita la privacy' : 'Abilita la privacy'}
                role="switch"
                aria-checked={isPrivacyEnabled}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isPrivacyEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>
            <p className="text-[10px] text-[var(--text-secondary)] mt-2 ml-12">
              Nasconde tutti gli importi con asterischi.
            </p>
          </div>
          {/* 👇 PULSANTE "INVITA UN AMICO" MODIFICATO CON WEB SHARE */}
          <div onClick={handleShareOrCopy} className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 shadow-lg cursor-pointer hover:bg-white/5 transition-all active:scale-[0.98] group">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[var(--text-primary)] text-sm flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-indigo-500/20 flex items-center justify-center text-base group-hover:bg-indigo-500/30 transition-colors" aria-hidden="true">📤</span>
                Invita un amico
              </span>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-[var(--text-secondary)] opacity-50 group-hover:opacity-100 transition-opacity" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* 5. ACCOUNT */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-sm font-semibold text-[var(--text-secondary)] uppercase tracking-wider">Account</span>
          <div className="flex-1 h-px bg-[var(--border)]" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div onClick={() => navigate('/changelog')} className="bg-[var(--bg-secondary)] border border-[var(--accent)]/30 rounded-2xl p-4 shadow-lg cursor-pointer hover:border-[var(--accent)] hover:bg-[var(--accent)]/5 transition-all active:scale-[0.98] group">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[var(--text-primary)] text-sm flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-amber-500/20 flex items-center justify-center text-base group-hover:bg-amber-500/30 transition-colors" aria-hidden="true">📋</span>
                Novità e Versioni
              </span>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-[var(--accent)] opacity-50 group-hover:opacity-100 transition-opacity" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </div>
          </div>
          <div onClick={() => setShowFeedbackModal(true)} className="bg-[var(--bg-secondary)] border-2 border-[var(--accent)]/30 rounded-2xl p-4 shadow-lg cursor-pointer hover:border-[var(--accent)] hover:bg-[var(--accent)]/5 transition-all active:scale-[0.98] group">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[var(--text-primary)] text-sm flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-[var(--accent)]/20 flex items-center justify-center text-base group-hover:bg-[var(--accent)]/30 transition-colors" aria-hidden="true">💬</span>
                <span className="text-[var(--accent)]">Invia feedback</span>
              </span>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-[var(--accent)] opacity-50 group-hover:opacity-100 transition-opacity" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </div>
          </div>
          <div onClick={signOut} className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 shadow-lg cursor-pointer hover:bg-white/5 transition-all active:scale-[0.98] group">
            <div className="flex items-center justify-between">
              <span className="font-medium text-sm flex items-center gap-3 text-[var(--danger)]">
                <span className="w-9 h-9 rounded-xl bg-[var(--danger)]/20 flex items-center justify-center text-base group-hover:bg-[var(--danger)]/30 transition-colors" aria-hidden="true">🚪</span>
                Logout
              </span>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-[var(--danger)] opacity-50 group-hover:opacity-100 transition-opacity" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* 6. FOOTER */}
      <p className="text-xs text-[var(--text-secondary)] text-center pt-2">
        Fin.Io v1.0 • {new Date().getFullYear()}
      </p>

      {/* 7. MODALI CON LAZY LOADING */}
      {showCategories && <CategoryManager onClose={() => setShowCategories(false)} />}
      {showBudgetModal && <BudgetManagerModal onClose={() => setShowBudgetModal(false)} />}
      
      {showExportModal && (
        <Suspense fallback={<div className="fixed inset-0 bg-black/50 flex items-center justify-center"><div className="animate-spin w-8 h-8 border-4 border-[var(--accent)] border-t-transparent rounded-full" /></div>}>
          <ExportModal onClose={() => setShowExportModal(false)} />
        </Suspense>
      )}
      
      {showFeedbackModal && <FeedbackModal onClose={() => setShowFeedbackModal(false)} />}

      {/* 8. MODALE MODIFICA PROFILO */}
      {showEditProfile && (
        <div 
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4"
          onClick={handleEditOverlayClick}
        >
          <div
            ref={editModalRef}
            className="w-full max-w-md bg-[var(--bg-secondary)] border border-[var(--border)] rounded-3xl p-6 shadow-2xl animate-zoom-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-lg font-bold text-[var(--text-primary)]">Modifica profilo</h2>
              <button onClick={() => setShowEditProfile(false)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-2xl leading-none" aria-label="Chiudi modifica profilo">&times;</button>
            </div>

            {editError && (
              <div className="bg-[var(--danger)]/20 border border-[var(--danger)]/30 text-[var(--danger)] p-3 rounded-xl text-sm mb-4">
                {editError}
              </div>
            )}

            <form onSubmit={handleUpdateProfile} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1">Nome visualizzato</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Il tuo nome"
                  className="w-full bg-white/5 border border-[var(--border)] rounded-xl px-4 py-3 text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50 transition-all"
                  required
                />
                <p className="text-[10px] text-[var(--text-secondary)] mt-1">Questo nome apparirà nella card del profilo</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1">Email</label>
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="w-full bg-white/5 border border-[var(--border)] rounded-xl px-4 py-3 text-[var(--text-secondary)] cursor-not-allowed opacity-70"
                />
                <p className="text-[10px] text-[var(--text-secondary)] mt-1">Per modificare l'email, contatta il supporto</p>
              </div>

              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[var(--border)]" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="px-2 bg-[var(--bg-secondary)] text-[var(--text-secondary)]">Sicurezza</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowEditProfile(false)
                  setShowChangePassword(true)
                }}
                className="w-full flex items-center justify-between bg-white/5 hover:bg-white/10 rounded-xl px-4 py-3 transition-colors"
              >
                <span className="text-sm text-[var(--text-primary)] flex items-center gap-3">
                  <span className="text-base" aria-hidden="true">🔐</span>
                  Cambia password
                </span>
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 text-[var(--text-secondary)]" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                </svg>
              </button>

              <div className="flex gap-3">
                <button type="button" onClick={() => setShowEditProfile(false)} className="flex-1 px-4 py-2 rounded-full text-sm font-medium bg-white/5 text-[var(--text-primary)] hover:bg-white/10 transition-colors">
                  Annulla
                </button>
                <button type="submit" disabled={editLoading} className={`flex-1 px-4 py-2 rounded-full text-sm font-medium bg-[var(--accent)] text-[var(--bg-primary)] hover:bg-[var(--accent-hover)] transition-colors active:scale-95 ${editLoading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                  {editLoading ? 'Salvataggio...' : 'Salva modifiche'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 9. MODALE CAMBIA PASSWORD */}
      {showChangePassword && (
        <ChangePasswordModal onClose={() => setShowChangePassword(false)} />
      )}

      {/* 10. MODALE PIANI DI ABBONAMENTO */}
      {showPricing && <PricingModal onClose={() => setShowPricing(false)} />}
    </div>
  )
}