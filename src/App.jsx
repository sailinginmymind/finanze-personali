import { useState, lazy, Suspense, useEffect, useRef, useCallback, memo } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { useTransactions } from './context/TransactionContext'
import { seedData } from './utils/seedData'
import Sidebar from './components/Layout/Sidebar'
import BottomNav from './components/Layout/BottomNav'
import TransactionForm from './components/TransactionForm'
import InstallBanner from './components/InstallBanner'
import UpdateBanner from './components/UpdateBanner'
import OfflineBanner from './components/OfflineBanner'
import { useServiceWorkerUpdate } from './hooks/useServiceWorkerUpdate' // 👈 Hook importato

const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const TransactionsPage = lazy(() => import('./pages/TransactionsPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'))
const SubscriptionsPage = lazy(() => import('./pages/SubscriptionsPage'))
const ChangelogPage = lazy(() => import('./pages/ChangelogPage'))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    const main = document.querySelector('main')
    if (main) {
      main.scrollTo(0, 0)
    }
  }, [pathname])
  return null
}

function PageFallback() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="bg-[var(--bg-secondary)] rounded-2xl p-6 h-40 border border-[var(--border)]">
        <div className="w-32 h-4 bg-white/10 rounded" />
        <div className="w-48 h-8 bg-white/10 rounded mt-3" />
        <div className="flex gap-4 mt-4">
          <div className="w-24 h-6 bg-white/10 rounded" />
          <div className="w-24 h-6 bg-white/10 rounded" />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[var(--bg-secondary)] rounded-2xl p-5 h-60 border border-[var(--border)]">
          <div className="w-36 h-5 bg-white/10 rounded mb-4" />
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="w-16 h-4 bg-white/10 rounded" />
                <div className="flex-1 h-5 bg-white/10 rounded" />
              </div>
            ))}
          </div>
        </div>
        <div className="bg-[var(--bg-secondary)] rounded-2xl p-5 h-60 border border-[var(--border)]">
          <div className="w-36 h-5 bg-white/10 rounded mb-4" />
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="w-16 h-4 bg-white/10 rounded" />
                <div className="flex-1 h-5 bg-white/10 rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function App() {
  const [showForm, setShowForm] = useState(false)
  const { transactions } = useTransactions()

  // 👈 AGGIUNTA: Gestione aggiornamento Service Worker
  const { isUpdateAvailable, updateApp } = useServiceWorkerUpdate()

  const handleSeed = useCallback(() => {
    if (transactions.length > 0) {
      if (!window.confirm('Sostituire i dati esistenti con quelli demo?')) return
    }
    seedData()
  }, [transactions])

  return (
    <div className="h-screen h-[100dvh] w-full min-h-0 overflow-hidden bg-[var(--bg-primary)] text-[var(--text-primary)] font-sans flex flex-col">
      
      <OfflineBanner />

      <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
        <Sidebar onSeed={handleSeed} />
        <ScrollToTop />

        <main className="flex-1 min-h-0 h-full overflow-y-auto pb-32 md:pb-12 md:ml-64 safe-top -webkit-overflow-scrolling-touch relative z-0">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-6">
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route id="dashboard" path="/" element={<DashboardPage />} />
                <Route id="transactions" path="/transactions" element={<TransactionsPage />} />
                <Route id="profile" path="/profile" element={<ProfilePage />} />
                <Route id="analytics" path="/analytics" element={<AnalyticsPage />} />
                <Route id="subscriptions" path="/subscriptions" element={<SubscriptionsPage />} />
                <Route id="changelog" path="/changelog" element={<ChangelogPage />} />
              </Routes>
            </Suspense>
          </div>
        </main>
      </div>

      <BottomNav onAdd={() => setShowForm(true)} />
      <button onClick={() => setShowForm(true)} className="hidden md:flex fixed bottom-8 right-8 z-40 w-14 h-14 bg-gradient-to-r from-[var(--accent)] to-[var(--accent-hover)] rounded-2xl items-center justify-center text-[var(--bg-primary)] text-2xl shadow-lg shadow-[var(--accent)]/30 hover:scale-105 active:scale-95 transition-transform" aria-label="Aggiungi transazione">+</button>
      {showForm && <TransactionForm onClose={() => setShowForm(false)} />}
      
      {/* 👈 Banner di aggiornamento PWA intelligente */}
      <UpdateBanner isAvailable={isUpdateAvailable} onUpdate={updateApp} />
      
      <InstallBanner />
    </div>
  )
}

export default memo(App)