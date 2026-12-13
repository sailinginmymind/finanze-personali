import React, { Suspense, lazy } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import { TransactionProvider } from './context/TransactionContext'
import { CategoriesProvider } from './context/CategoriesContext'
import { BudgetProvider } from './context/BudgetContext'
import { PrivacyProvider } from './context/PrivacyContext'
import { SavingsProvider } from './context/SavingsContext'
import { ThemeProvider } from './context/ThemeContext'
import { SubscriptionsProvider } from './context/SubscriptionsContext'
import { DataProvider } from './context/DataProvider'

import './index.css'

// ============================================================
// 1. LAZY LOADING DELLE PAGINE (CODE SPLITTING)
// ============================================================
const App = lazy(() => import('./App'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const RegisterPage = lazy(() => import('./pages/RegisterPage'))

// ============================================================
// 2. COMPONENTE DI CARICAMENTO (FALLBACK)
// ============================================================
function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-[var(--bg-primary)]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-4 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-[var(--text-secondary)] animate-pulse">Caricamento...</p>
      </div>
    </div>
  )
}

// ============================================================
// 3. ERROR BOUNDARY
// ============================================================
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null, errorInfo: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('🔥 Errore catturato da ErrorBoundary:', error, errorInfo)
    this.setState({ errorInfo })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center bg-[var(--bg-primary)]">
          <div className="text-6xl mb-4">😵</div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-2">
            Qualcosa è andato storto
          </h1>
          <p className="text-[var(--text-secondary)] max-w-md mb-6">
            Si è verificato un errore imprevisto. Prova a ricaricare la pagina.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[var(--accent)] text-[var(--bg-primary)] rounded-full font-medium hover:bg-[var(--accent-hover)] transition-colors"
            >
              🔄 Ricarica
            </button>
            <button
              onClick={() => window.location.href = '/'}
              className="px-6 py-2.5 bg-white/5 text-[var(--text-primary)] rounded-full font-medium hover:bg-white/10 transition-colors"
            >
              🏠 Home
            </button>
          </div>
          {import.meta.env.DEV && this.state.error && (
            <details className="mt-6 w-full max-w-2xl text-left bg-[var(--bg-secondary)] p-4 rounded-xl border border-[var(--border)]">
              <summary className="cursor-pointer text-sm font-medium text-[var(--text-secondary)]">
                📋 Dettagli errore (solo sviluppo)
              </summary>
              <pre className="mt-2 text-xs text-[var(--text-secondary)] overflow-auto whitespace-pre-wrap max-h-60">
                {this.state.error?.toString()}
                {this.state.errorInfo?.componentStack}
              </pre>
            </details>
          )}
        </div>
      )
    }
    return this.props.children
  }
}

// ============================================================
// 4. PROTECTED ROUTE (solo utenti autenticati)
// ============================================================
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) {
    return <PageLoader />
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return children
}

// ============================================================
// 5. SINGLETON PER EVITARE DOPPIO MOUNT
// ============================================================
const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Elemento #root non trovato nel DOM!')
}

if (!window.__ROOT_INSTANCE__) {
  window.__ROOT_INSTANCE__ = ReactDOM.createRoot(rootElement)
}

const root = window.__ROOT_INSTANCE__

// ============================================================
// 6. RENDER DELL'APP CON LAZY LOADING
// ============================================================
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <BrowserRouter basename="/finanze-personali/">
        <AuthProvider>
          <ThemeProvider>
            <PrivacyProvider>
              <DataProvider>
                <BudgetProvider>
                  <CategoriesProvider>
                    <TransactionProvider>
                      <SavingsProvider>
                        <SubscriptionsProvider>
                          <Suspense fallback={<PageLoader />}>
                            <Routes>
                              <Route path="/login" element={<LoginPage />} />
                              <Route path="/register" element={<RegisterPage />} />
                              <Route
                                path="/*"
                                element={
                                  <ProtectedRoute>
                                    <App />
                                  </ProtectedRoute>
                                }
                              />
                            </Routes>
                          </Suspense>
                        </SubscriptionsProvider>
                      </SavingsProvider>
                    </TransactionProvider>
                  </CategoriesProvider>
                </BudgetProvider>
              </DataProvider>
            </PrivacyProvider>
          </ThemeProvider>
        </AuthProvider>
        
        {/* Toaster */}
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 4000,
            style: {
              background: 'var(--bg-secondary)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border)',
              borderRadius: '16px',
              padding: '16px 20px',
              boxShadow: '0 8px 30px var(--shadow)',
              maxWidth: '480px',
            },
            success: {
              iconTheme: {
                primary: '#2e9e7b',
                secondary: 'white',
              },
            },
            error: {
              iconTheme: {
                primary: '#c4554d',
                secondary: 'white',
              },
            },
          }}
        />
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>
)
// ============================================================
// 7. REGISTRAZIONE SERVICE WORKER (PWA)
// ============================================================
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(registration => {
        console.log('✅ Service Worker registrato con successo:', registration);
      })
      .catch(error => {
        console.error('❌ Errore registrazione Service Worker:', error);
      });
  });
}