import { useState, useEffect } from 'react' // 👈 Aggiunto useEffect
import { createPortal } from 'react-dom' // 👈 Aggiunto createPortal
import { useSavings } from '../context/SavingsContext'
import { usePrivacy } from '../context/PrivacyContext'
import { formatCurrency, maskCurrency } from '../utils/format'
import AmountInput from './AmountInput'
import toast from 'react-hot-toast'

export default function SavingsGoals() {
  const { goals, addGoal, deleteGoal, addSavings, loadGoals } = useSavings()
  const { isPrivacyEnabled } = usePrivacy()
  const fmt = isPrivacyEnabled ? maskCurrency : formatCurrency
  const [showForm, setShowForm] = useState(false)
  const [newGoal, setNewGoal] = useState({ name: '', targetAmount: '', deadline: '', monthlyContribution: '' })
  const [selectedGoal, setSelectedGoal] = useState(null)
  const [contributionAmount, setContributionAmount] = useState('')
  const [showInfo, setShowInfo] = useState(false)
  const [isAdding, setIsAdding] = useState(false)

  const handleAddGoal = async (e) => {
    e.preventDefault()
    if (!newGoal.name || !newGoal.targetAmount) return
    try {
      await addGoal(newGoal.name, newGoal.targetAmount, newGoal.deadline, newGoal.monthlyContribution)
      setNewGoal({ name: '', targetAmount: '', deadline: '', monthlyContribution: '' })
      setShowForm(false)
      toast.success('🎯 Obiettivo di risparmio creato con successo!')
    } catch (error) {
      toast.error('❌ Errore nella creazione dell\'obiettivo: ' + error.message)
    }
  }

  const handleAddContribution = async (goalId) => {
    const amount = parseFloat(contributionAmount)
    if (!amount || amount <= 0) {
      toast.error('⚠️ Inserisci un importo valido maggiore di 0')
      return
    }

    setIsAdding(true)
    try {
      await addSavings(goalId, amount)
      setContributionAmount('')
      setSelectedGoal(null)
      toast.success('✅ Risparmio aggiunto con successo!')
    } catch (error) {
      toast.error('❌ Errore nell\'aggiunta del risparmio: ' + error.message)
    } finally {
      setIsAdding(false)
    }
  }

  const calculateMonthlyNeeded = (goal) => {
    if (!goal.deadline) return null
    const now = new Date()
    const deadline = new Date(goal.deadline)
    if (isNaN(deadline.getTime())) return null
    const months = (deadline.getFullYear() - now.getFullYear()) * 12 +
                   (deadline.getMonth() - now.getMonth())
    if (months <= 0) return null
    const target = parseFloat(goal.targetAmount) || 0
    const saved = parseFloat(goal.savedAmount) || 0
    const remaining = target - saved
    if (remaining <= 0) return null
    const needed = remaining / months
    return isFinite(needed) ? needed : null
  }

  const openInfo = () => setShowInfo(true)
  const closeInfo = () => setShowInfo(false)

  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-lg space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-[var(--accent)]" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Obiettivi di risparmio
          </h2>
          <button
            onClick={openInfo}
            className="w-5 h-5 rounded-full bg-[var(--accent)]/20 text-[var(--accent)] text-xs font-bold flex items-center justify-center hover:bg-[var(--accent)]/30 transition-colors"
            aria-label="Informazioni sugli obiettivi di risparmio"
          >
            i
          </button>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="text-xs bg-[var(--accent)]/20 text-[var(--accent)] hover:bg-[var(--accent)]/30 px-3 py-1.5 rounded-full transition-colors"
        >
          {showForm ? '✕' : '+ Nuovo'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleAddGoal} className="bg-white/5 rounded-xl p-4 space-y-3">
          <input
            type="text"
            placeholder="Nome obiettivo (es. Vacanze estive)"
            value={newGoal.name}
            onChange={(e) => setNewGoal({ ...newGoal, name: e.target.value })}
            className="w-full bg-white/5 border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <AmountInput
              value={newGoal.targetAmount}
              onChange={(value) => setNewGoal({ ...newGoal, targetAmount: value })}
              placeholder="Importo target"
              className="w-full bg-white/5 border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
            />
            <AmountInput
              value={newGoal.monthlyContribution}
              onChange={(value) => setNewGoal({ ...newGoal, monthlyContribution: value })}
              placeholder="Contributo mensile"
              className="w-full bg-white/5 border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
            />
          </div>
          <input
            type="date"
            placeholder="Scadenza (opzionale)"
            value={newGoal.deadline}
            onChange={(e) => setNewGoal({ ...newGoal, deadline: e.target.value })}
            className="w-full bg-white/5 border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
          />
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="flex-1 px-4 py-2 rounded-full text-sm font-medium bg-white/5 text-[var(--text-primary)] hover:bg-white/10 transition-colors"
            >
              Annulla
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 rounded-full text-sm font-medium bg-[var(--accent)] text-[var(--bg-primary)] hover:bg-[var(--accent-hover)] transition-colors"
            >
              Crea obiettivo
            </button>
          </div>
        </form>
      )}

      {goals.length === 0 ? (
        <p className="text-center text-[var(--text-secondary)] text-sm py-8">
          Nessun obiettivo di risparmio impostato.
          <br />
          <span className="text-xs">Clicca su "+ Nuovo" per iniziare! 🎯</span>
        </p>
      ) : (
        <div className="space-y-4">
          {goals.map(goal => {
            const saved = parseFloat(goal.savedAmount) || 0
            const target = parseFloat(goal.targetAmount) || 0
            const progress = target > 0 ? Math.min((saved / target) * 100, 100) : 0
            const isComplete = progress >= 100
            const monthlyNeeded = calculateMonthlyNeeded(goal)
            const monthlyContribution = parseFloat(goal.monthlyContribution) || 0

            return (
              <div key={goal.id} className="bg-white/5 rounded-xl p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-medium text-[var(--text-primary)]">{goal.name}</h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {fmt(saved)} / {fmt(target)}
                      {goal.deadline && (
                        <span className="ml-2">
                          · Scadenza: {new Date(goal.deadline).toLocaleDateString('it-IT')}
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => {
                        setSelectedGoal(goal.id)
                        setContributionAmount('')
                      }}
                      className="text-xs text-[var(--accent)] hover:text-[var(--accent-hover)] px-2 py-1 rounded hover:bg-white/5 transition-colors"
                      aria-label={`Aggiungi risparmio a ${goal.name}`}
                    >
                      + Aggiungi
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(`Eliminare l'obiettivo "${goal.name}"?`)) {
                          deleteGoal(goal.id)
                          toast.success(`🗑️ Obiettivo "${goal.name}" eliminato`)
                        }
                      }}
                      className="text-xs text-[var(--text-secondary)] hover:text-[var(--danger)] px-2 py-1 rounded hover:bg-white/5 transition-colors"
                      aria-label={`Elimina obiettivo ${goal.name}`}
                    >
                      🗑️
                    </button>
                  </div>
                </div>

                <div className="w-full h-2 bg-[var(--border)] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      isComplete ? 'bg-[var(--success)]' : 'bg-[var(--accent)]'
                    }`}
                    style={{ width: `${Math.min(progress, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-[var(--text-secondary)]">
                  <span>{isComplete ? '✅ Completato!' : `${Math.round(progress)}%`}</span>
                  {monthlyNeeded !== null && !isComplete && (
                    <span>Devi risparmiare {fmt(monthlyNeeded)}/mese</span>
                  )}
                  {monthlyContribution > 0 && (
                    <span>Contributo: {fmt(monthlyContribution)}/mese</span>
                  )}
                </div>

                {selectedGoal === goal.id && (
                  <div className="flex gap-2 mt-2">
                    <AmountInput
                      value={contributionAmount}
                      onChange={(value) => setContributionAmount(value)}
                      placeholder="Importo"
                      className="flex-1 bg-white/5 border border-[var(--border)] rounded-lg px-3 py-1.5 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
                    />
                    <button
                      onClick={() => handleAddContribution(goal.id)}
                      disabled={isAdding}
                      className={`px-4 py-1.5 rounded-lg text-sm font-medium bg-[var(--accent)] text-[var(--bg-primary)] hover:bg-[var(--accent-hover)] transition-colors ${
                        isAdding ? 'opacity-50 cursor-not-allowed' : ''
                      }`}
                    >
                      {isAdding ? 'Salvataggio...' : 'Salva'}
                    </button>
                    <button
                      onClick={() => setSelectedGoal(null)}
                      className="px-3 py-1.5 rounded-lg text-sm font-medium bg-white/5 text-[var(--text-secondary)] hover:bg-white/10 transition-colors"
                    >
                      ✕
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* 👇 MODIFICA: createPortal */}
      {showInfo && createPortal(
        <InfoModal onClose={closeInfo} />,
        document.body
      )}
    </div>
  )
}

// ============================================================
// MODALE INFO – OTTIMIZZATO CON BLOCCO SCROLL E CENTRAGGIO
// ============================================================
function InfoModal({ onClose }) {
  // 👇 AGGIUNTO: Blocca lo scroll del body quando il modale è aperto
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4" onClick={onClose}>
      <div 
        className="w-full max-w-lg bg-[var(--bg-secondary)] border border-[var(--border)] rounded-3xl p-6 shadow-2xl max-h-[85vh] overflow-y-auto animate-zoom-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
            <span aria-hidden="true">🎯</span> Come funzionano gli obiettivi
          </h3>
          <button
            onClick={onClose}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-2xl leading-none"
            aria-label="Chiudi informazioni"
          >
            &times;
          </button>
        </div>

        <div className="space-y-4 text-sm text-[var(--text-secondary)]">
          <p>
            Definisci un traguardo di risparmio e monitora i progressi.
          </p>

          <div className="bg-white/5 rounded-xl p-4 space-y-2">
            <p className="text-[var(--text-primary)] font-medium">📝 Creazione</p>
            <ul className="space-y-1.5 list-disc list-inside">
              <li><strong>Nome</strong> – Cosa vuoi risparmiare</li>
              <li><strong>Importo target</strong> – Quanto ti serve in totale</li>
              <li><strong>Scadenza</strong> (opzionale) – Entro quando</li>
              <li><strong>Contributo mensile</strong> (opzionale) – Quanto pensi di risparmiare al mese</li>
            </ul>
          </div>

          <div className="bg-white/5 rounded-xl p-4 space-y-2">
            <p className="text-[var(--text-primary)] font-medium">📊 Monitoraggio</p>
            <ul className="space-y-1.5 list-disc list-inside">
              <li>La <span className="text-[var(--accent)]">barra arancione</span> mostra l'avanzamento. Diventa <span className="text-[var(--success)]">verde</span> quando completato.</li>
              <li>Se hai una scadenza, viene indicato <strong>quanto risparmiare al mese</strong>.</li>
              <li>Usa <span className="text-[var(--accent)] font-medium">"+ Aggiungi"</span> per registrare un versamento.</li>
            </ul>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full mt-4 px-4 py-2 rounded-full text-sm font-medium bg-[var(--accent)] text-[var(--bg-primary)] hover:bg-[var(--accent-hover)] transition-colors"
        >
          Ho capito
        </button>
      </div>
    </div>
  )
}