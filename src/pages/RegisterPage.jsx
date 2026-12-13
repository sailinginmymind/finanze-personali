import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function RegisterPage() {
  const [step, setStep] = useState(1)
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { signUp } = useAuth()
  const navigate = useNavigate()

  const totalSteps = 3

  // 👇 Validazione email con regex
  const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  const validateStep = () => {
    setError('')
    if (step === 1) {
      if (!displayName.trim()) {
        setError('Inserisci il tuo nome')
        return false
      }
      return true
    }
    if (step === 2) {
      if (!email.trim()) {
        setError('Inserisci la tua email')
        return false
      }
      if (!isValidEmail(email)) {
        setError('❌ Email non valida. Inserisci un indirizzo email corretto (es. nome@dominio.com)')
        return false
      }
      return true
    }
    if (step === 3) {
      if (password.length < 6) {
        setError('La password deve essere almeno di 6 caratteri')
        return false
      }
      if (password !== confirmPassword) {
        setError('Le password non coincidono')
        return false
      }
      return true
    }
    return true
  }

  const handleNext = () => {
    if (validateStep()) {
      if (step < totalSteps) {
        setStep(step + 1)
      } else {
        handleSubmit()
      }
    }
  }

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1)
      setError('')
    }
  }

  const handleSubmit = async () => {
    setLoading(true)
    setError('')
    try {
      await signUp(email, password, displayName.trim())
      navigate('/login', { state: { message: '✅ Registrazione completata! Ora puoi accedere.' } })
    } catch (err) {
      setError(err.message)
      setStep(3)
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleNext()
    }
  }

  // ============================================================
  // RENDER STEP 1 – NOME
  // ============================================================
  const renderStep1 = () => (
    <div className="space-y-6 animate-fade-in">
      <div className="text-center">
        <div className="w-14 h-14 bg-gradient-to-br from-[var(--accent)] to-[var(--accent-hover)] rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-[var(--accent)]/30">
          <span className="text-2xl font-bold text-[var(--bg-primary)]">F</span>
        </div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Crea il tuo account</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">Inizia con il tuo nome</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1">
          Come vuoi essere chiamato?
        </label>
        <input
          type="text"
          placeholder="Mario Rossi"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          onKeyDown={handleKeyDown}
          className="w-full bg-white/5 border border-[var(--border)] rounded-xl px-4 py-3 text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50 transition-all"
          required
          autoFocus
        />
        <p className="text-xs text-[var(--text-secondary)] mt-2">
          Il nome che apparirà nel tuo profilo
        </p>
      </div>
    </div>
  )

  // ============================================================
  // RENDER STEP 2 – EMAIL (con validazione)
  // ============================================================
  const renderStep2 = () => (
    <div className="space-y-6 animate-fade-in">
      <div className="text-center">
        <div className="w-14 h-14 bg-gradient-to-br from-[var(--accent)] to-[var(--accent-hover)] rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-[var(--accent)]/30">
          <span className="text-2xl font-bold text-[var(--bg-primary)]">F</span>
        </div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">La tua email</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">Inserisci l'email per il login</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1">
          Email
        </label>
        <input
          type="email"
          placeholder="la.tua@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={handleKeyDown}
          className={`w-full bg-white/5 border rounded-xl px-4 py-3 text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50 transition-all ${
            error && error.includes('email') ? 'border-[var(--danger)]' : 'border-[var(--border)]'
          }`}
          required
          autoFocus
        />
        <p className="text-xs text-[var(--text-secondary)] mt-2">
          Non condivideremo la tua email con nessuno
        </p>
        {error && error.includes('email') && (
          <div className="mt-2 text-sm text-[var(--danger)] bg-[var(--danger)]/10 rounded-xl px-3 py-2 border border-[var(--danger)]/20">
            {error}
          </div>
        )}
      </div>
    </div>
  )

  // ============================================================
  // RENDER STEP 3 – PASSWORD
  // ============================================================
  const renderStep3 = () => (
    <div className="space-y-5 animate-fade-in">
      <div className="text-center">
        <div className="w-14 h-14 bg-gradient-to-br from-[var(--accent)] to-[var(--accent-hover)] rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-[var(--accent)]/30">
          <span className="text-2xl font-bold text-[var(--bg-primary)]">F</span>
        </div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Scegli una password</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">Minimo 6 caratteri</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1">
          Password
        </label>
        <div className="relative">
          <input
            type={showPassword ? 'text' : 'password'}
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full bg-white/5 border border-[var(--border)] rounded-xl px-4 py-3 pr-12 text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50 transition-all"
            required
            minLength={6}
            autoFocus
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            tabIndex="-1"
          >
            {showPassword ? (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12c1.292 4.338 5.31 7.5 10.066 7.5.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            )}
          </button>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1">
          Conferma password
        </label>
        <div className="relative">
          <input
            type={showConfirmPassword ? 'text' : 'password'}
            placeholder="Ripeti la password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full bg-white/5 border border-[var(--border)] rounded-xl px-4 py-3 pr-12 text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50 transition-all"
            required
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            tabIndex="-1"
          >
            {showConfirmPassword ? (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12c1.292 4.338 5.31 7.5 10.066 7.5.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {error && !error.includes('email') && (
        <div className="bg-[var(--danger)]/20 border border-[var(--danger)]/30 text-[var(--danger)] p-3 rounded-xl text-sm">
          {error}
        </div>
      )}
    </div>
  )

  // ============================================================
  // INDICATORE DEI PASSI
  // ============================================================
  const renderStepIndicator = () => (
    <div className="flex items-center justify-center gap-2 mb-6">
      {[1, 2, 3].map((s) => (
        <div
          key={s}
          className={`h-1.5 rounded-full transition-all duration-300 ${
            s === step
              ? 'w-8 bg-[var(--accent)]'
              : s < step
              ? 'w-4 bg-[var(--accent)]/50'
              : 'w-4 bg-[var(--border)]'
          }`}
        />
      ))}
    </div>
  )

  // ============================================================
  // RENDER PRINCIPALE
  // ============================================================
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)] p-4">
      <div className="w-full max-w-md bg-[var(--bg-secondary)] border border-[var(--border)] rounded-3xl p-6 sm:p-8 shadow-2xl">
        
        {/* Indicatore dei passi */}
        {renderStepIndicator()}

        {/* Contenuto dello step */}
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}

        {/* Pulsanti di navigazione */}
        {step !== 3 && (
          <div className="mt-6 flex gap-3">
            {step > 1 && (
              <button
                type="button"
                onClick={handleBack}
                className="flex-1 px-4 py-2.5 rounded-full text-sm font-medium bg-white/5 text-[var(--text-primary)] hover:bg-white/10 transition-colors"
              >
                ← Indietro
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className={`${step > 1 ? 'flex-1' : 'w-full'} px-4 py-2.5 rounded-full text-sm font-medium bg-gradient-to-r from-[var(--accent)] to-[var(--accent-hover)] text-[var(--bg-primary)] hover:shadow-lg hover:shadow-[var(--accent)]/30 transition-all active:scale-[0.98]`}
            >
              Avanti →
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={handleBack}
              className="flex-1 px-4 py-2.5 rounded-full text-sm font-medium bg-white/5 text-[var(--text-primary)] hover:bg-white/10 transition-colors"
            >
              ← Indietro
            </button>
            <button
              type="button"
              onClick={handleNext}
              disabled={loading}
              className={`flex-1 px-4 py-2.5 rounded-full text-sm font-medium bg-gradient-to-r from-[var(--accent)] to-[var(--accent-hover)] text-[var(--bg-primary)] transition-all active:scale-[0.98] ${
                loading ? 'opacity-70 cursor-not-allowed' : 'hover:shadow-lg hover:shadow-[var(--accent)]/30'
              }`}
            >
              {loading ? 'Registrazione...' : 'Registrati'}
            </button>
          </div>
        )}

        {/* Link per chi ha già un account */}
        <p className="text-center text-sm text-[var(--text-secondary)] mt-6">
          Hai già un account?{' '}
          <Link to="/login" className="text-[var(--accent)] hover:text-[var(--accent-hover)] font-medium transition-colors">
            Accedi
          </Link>
        </p>

        <p className="text-center text-[10px] text-[var(--text-secondary)] mt-4 opacity-50">
          Fin.Io v1.0
        </p>
      </div>
    </div>
  )
}