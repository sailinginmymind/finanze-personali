import { useState, useEffect, useRef, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { useSubscriptions, PRESET_SUBSCRIPTIONS } from '../context/SubscriptionsContext'
import { usePrivacy } from '../context/PrivacyContext'
import { formatCurrency, maskCurrency } from '../utils/format'
import { InfoIcon } from './InfoSystem'
import {
  LAST_DAY_OF_MONTH,
  normalizeBillingDay,
  getBillingLabelWithShift,
  getEffectiveBillingDate,
  daysUntilNextBilling
} from '../utils/billing'
import toast from 'react-hot-toast'

// ============================================================
// STORAGE
// ============================================================
const STORAGE_KEY = 'finio_subscriptions_expanded'

function getInitialExpanded() {
  try { return localStorage.getItem(STORAGE_KEY) === 'true' } catch { return false }
}

// ============================================================
// RIGA ABBONAMENTO (cliccabile + toggle distanziato)
// ============================================================
function SubscriptionRow({ sub, fmt, onToggle, onOpenDetail }) {
  return (
    <div
      className={`flex items-center justify-between gap-3 bg-white/5 rounded-xl px-3 py-2.5 hover:bg-white/10 transition-colors ${!sub.is_active ? 'opacity-60' : ''}`}
    >
      {/* Area cliccabile (icona + nome + meta) */}
      <button
        onClick={onOpenDetail}
        className="flex items-center gap-3 min-w-0 flex-1 text-left rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40 -m-1 p-1"
        aria-label={`Apri dettagli di ${sub.name}`}
      >
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 text-base font-medium"
          style={{ backgroundColor: `${sub.color}25`, color: sub.color }}
          aria-hidden="true"
        >
          {sub.icon || sub.name.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-[var(--text-primary)] truncate">{sub.name}</p>
          <p className="text-[10px] text-[var(--text-secondary)]">
            {getBillingLabelWithShift(sub.next_billing_day)} · <span className="tabular-nums">{fmt(sub.amount)}</span>
          </p>
        </div>
      </button>

      {/* Toggle separato con più respiro */}
      <button
        onClick={onToggle}
        className={`shrink-0 text-[10px] font-semibold px-3 py-1.5 rounded-full border transition-all active:scale-95 ${
          sub.is_active
            ? 'bg-[var(--success)]/15 text-[var(--success)] border-[var(--success)]/30 hover:bg-[var(--success)]/25'
            : 'bg-[var(--text-secondary)]/10 text-[var(--text-secondary)] border-[var(--text-secondary)]/30 hover:bg-[var(--accent)]/15 hover:text-[var(--accent)] hover:border-[var(--accent)]/40'
        }`}
        aria-label={sub.is_active ? `Metti in pausa ${sub.name}` : `Riattiva ${sub.name}`}
        title={sub.is_active ? 'Clicca per mettere in pausa' : 'Clicca per riattivare'}
      >
        {sub.is_active ? 'Attivo' : 'Inattivo'}
      </button>
    </div>
  )
}

// ============================================================
// CARD DETTAGLIO ABBONAMENTO
// ============================================================
function SubscriptionDetailModal({ sub, fmt, onClose, onEdit, onDelete }) {
  useEffect(() => {
    const original = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = original }
  }, [])

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const nextDate = getEffectiveBillingDate(sub.next_billing_day)
  const daysLeft = daysUntilNextBilling(sub.next_billing_day)
  const nextDateLabel = nextDate.date.toLocaleDateString('it-IT', {
    day: 'numeric', month: 'long', year: 'numeric'
  })
  const billingLabel = getBillingLabelWithShift(sub.next_billing_day)
  const annual = parseFloat(sub.amount || 0) * 12

  return (
    <div
      className="fixed inset-0 z-[65] bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="
          w-full max-w-full sm:max-w-md
          bg-[var(--bg-secondary)] border border-[var(--border)]
          rounded-3xl shadow-2xl
          max-h-[88vh] max-h-[88dvh]
          flex flex-col overflow-hidden animate-zoom-in
        "
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Header con gradiente */}
        <div className="relative px-5 pt-5 pb-4 bg-gradient-to-br from-[var(--accent)]/15 via-[var(--accent)]/5 to-transparent border-b border-[var(--border)] shrink-0">
          <div className="flex justify-between items-start gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 text-2xl"
                style={{ backgroundColor: `${sub.color}25`, color: sub.color }}
                aria-hidden="true"
              >
                {sub.icon || sub.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] truncate">
                  {sub.name}
                </h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${sub.is_active ? 'bg-[var(--success)]/20 text-[var(--success)]' : 'bg-[var(--text-secondary)]/20 text-[var(--text-secondary)]'}`}>
                    {sub.is_active ? 'Attivo' : 'In pausa'}
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-2xl leading-none p-1 shrink-0"
              aria-label="Chiudi"
            >
              &times;
            </button>
          </div>
        </div>

        {/* Contenuto */}
        <div className="p-4 sm:p-5 space-y-3">
          {/* Importo + annuale */}
          <div className="bg-white/5 rounded-xl p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--text-secondary)]">Importo mensile</span>
              <span className="text-lg font-black text-[var(--danger)] tabular-nums">{fmt(sub.amount)}</span>
            </div>
            <div className="flex items-center justify-between mt-1 pt-2 border-t border-[var(--border)]/50">
              <span className="text-[10px] text-[var(--text-secondary)]">≈ annuale</span>
              <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">{fmt(annual)}</span>
            </div>
          </div>

          {/* Giorno addebito + prossima data */}
          <div className="bg-white/5 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--text-secondary)]">Giorno addebito</span>
              <span className="text-sm font-semibold text-[var(--text-primary)]">{billingLabel}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--text-secondary)]">Prossimo addebito</span>
              <span className="text-sm font-semibold text-[var(--text-primary)]">{nextDateLabel}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--text-secondary)]">Mancano</span>
              <span className={`text-sm font-semibold tabular-nums ${daysLeft <= 3 ? 'text-[var(--danger)]' : daysLeft <= 7 ? 'text-[var(--warning)]' : 'text-[var(--text-primary)]'}`}>
                {daysLeft === 0 ? 'Oggi' : daysLeft === 1 ? '1 giorno' : `${daysLeft} giorni`}
              </span>
            </div>
          </div>

          {!sub.is_active && (
            <div className="bg-[var(--text-secondary)]/10 border border-[var(--text-secondary)]/30 rounded-xl px-3 py-2">
              <p className="text-[10px] text-[var(--text-secondary)] leading-relaxed">
                💤 Questo abbonamento è <strong className="text-[var(--text-primary)]">in pausa</strong>. Non conta nel totale mensile. Puoi riattivarlo dalla lista con il badge <strong className="text-[var(--success)]">Inattivo</strong>.
              </p>
            </div>
          )}
        </div>

        {/* Footer azioni */}
        <div className="p-4 sm:p-5 pt-3 border-t border-[var(--border)] shrink-0 grid grid-cols-2 gap-2">
          <button
            onClick={onDelete}
            className="px-4 py-2.5 rounded-full text-sm font-medium bg-[var(--danger)]/15 text-[var(--danger)] hover:bg-[var(--danger)]/25 transition-colors active:scale-95"
          >
            🗑️ Elimina
          </button>
          <button
            onClick={onEdit}
            className="px-4 py-2.5 rounded-full text-sm font-medium bg-[var(--accent)] text-[var(--bg-primary)] hover:bg-[var(--accent-hover)] transition-colors active:scale-95"
          >
            ✏️ Modifica
          </button>
        </div>
      </div>
    </div>
  )
}

// ============================================================
// MODALE CONFERMA ELIMINAZIONE
// ============================================================
function ConfirmDeleteModal({ name, onConfirm, onCancel }) {
  useEffect(() => {
    const original = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = original }
  }, [])

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onCancel() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-full sm:max-w-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-3xl shadow-2xl p-5 sm:p-6 animate-zoom-in"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex justify-between items-start gap-3 mb-3">
          <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
            Eliminare "{name}"?
          </h3>
          <button
            onClick={onCancel}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-2xl leading-none p-1 shrink-0"
            aria-label="Chiudi"
          >
            &times;
          </button>
        </div>
        <p className="text-sm text-[var(--text-secondary)] mb-5">
          L'operazione non può essere annullata. Se vuoi solo sospenderlo, usa il toggle <strong className="text-[var(--text-primary)]">Attivo/Inattivo</strong>.
        </p>
        <div className="flex gap-2 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-full text-sm font-medium bg-white/5 text-[var(--text-primary)] hover:bg-white/10 transition-colors"
          >
            Annulla
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 rounded-full text-sm font-medium bg-[var(--danger)]/20 text-[var(--danger)] hover:bg-[var(--danger)]/30 transition-colors"
          >
            Elimina
          </button>
        </div>
      </div>
    </div>
  )
}

// ============================================================
// WIDGET PRINCIPALE
// ============================================================
export default function SubscriptionsWidget({ onInfo }) {
  const {
    subscriptions,
    addSubscription,
    updateSubscription,
    deleteSubscription,
    toggleSubscription
  } = useSubscriptions()
  const { isPrivacyEnabled } = usePrivacy()
  const fmt = isPrivacyEnabled ? maskCurrency : formatCurrency

  const [isExpanded, setIsExpanded] = useState(getInitialExpanded)
  const [showForm, setShowForm] = useState(false)
  const [editingSubscription, setEditingSubscription] = useState(null) // null = nuovo, oggetto = modifica
  const [selectedPreset, setSelectedPreset] = useState(null)
  const [detailTarget, setDetailTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    icon: '',
    color: '#607D8B',
    amount: '',
    next_billing_day: 1
  })
  const modalRef = useRef(null)

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, String(isExpanded)) } catch {}
  }, [isExpanded])

  useEffect(() => {
    if (!showForm) return
    const original = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = original }
  }, [showForm])

  useEffect(() => {
    if (!showForm) return
    const onKey = (e) => { if (e.key === 'Escape') setShowForm(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showForm])

  // ============================================================
  // DERIVED VALUES
  // ============================================================
  const activeSubscriptions = subscriptions.filter(s => s.is_active)
  const inactiveSubscriptions = subscriptions.filter(s => !s.is_active)
  const hasActiveSubscriptions = activeSubscriptions.length > 0
  const hasSubscriptions = subscriptions.length > 0

  const totalMonthly = activeSubscriptions.reduce((sum, s) => sum + parseFloat(s.amount || 0), 0)
  const totalYearly = totalMonthly * 12

  // ============================================================
  // PREVIEW DINAMICO 29-31
  // ============================================================
  const billingPreview = useMemo(() => {
    const day = formData.next_billing_day
    if (day === LAST_DAY_OF_MONTH) return null
    if (day < 29) return null

    const today = new Date()
    const months = []
    for (let i = 0; i < 6; i++) {
      const ref = new Date(today.getFullYear(), today.getMonth() + i, 1)
      const info = getEffectiveBillingDate(day, ref)
      const monthLabel = ref.toLocaleDateString('it-IT', { month: 'short' })
      months.push({
        label: monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1),
        effectiveDay: info.day,
        wasShifted: info.wasShifted
      })
    }
    return months
  }, [formData.next_billing_day])

  // ============================================================
  // HANDLERS
  // ============================================================
  const handlePresetSelect = (preset) => {
    setEditingSubscription(null)
    setSelectedPreset(preset)
    setFormData({
      name: preset.name,
      icon: preset.icon || '',
      color: preset.color || '#607D8B',
      amount: preset.defaultAmount > 0 ? preset.defaultAmount.toString() : '',
      next_billing_day: 1
    })
    setShowForm(true)
  }

  const handleCustomAdd = () => {
    setEditingSubscription(null)
    setSelectedPreset(null)
    setFormData({
      name: '',
      icon: '',
      color: '#607D8B',
      amount: '',
      next_billing_day: 1
    })
    setShowForm(true)
  }

  const handleEdit = (sub) => {
    setEditingSubscription(sub)
    setSelectedPreset(null)
    setFormData({
      name: sub.name,
      icon: sub.icon || '',
      color: sub.color || '#607D8B',
      amount: String(sub.amount || ''),
      next_billing_day: sub.next_billing_day
    })
    setDetailTarget(null)
    setShowForm(true)
  }

  const handleOpenDetail = (sub) => {
    setDetailTarget(sub)
  }

  const handleSubmit = async (e) => {
    if (e?.preventDefault) e.preventDefault()
    if (!formData.name || !formData.amount || parseFloat(formData.amount) <= 0) {
      toast.error('❌ Inserisci nome e importo validi')
      return
    }
    const payload = {
      ...formData,
      amount: parseFloat(formData.amount),
      next_billing_day: normalizeBillingDay(formData.next_billing_day)
    }
    try {
      if (editingSubscription) {
        await updateSubscription(editingSubscription.id, payload)
        toast.success(`✅ "${payload.name}" aggiornato`)
      } else {
        await addSubscription(payload)
        toast.success(`✅ Abbonamento "${payload.name}" aggiunto`)
      }
      setShowForm(false)
      setSelectedPreset(null)
      setEditingSubscription(null)
      setIsExpanded(true)
    } catch {
      toast.error('❌ Errore durante il salvataggio')
    }
  }

  const handleOverlayClick = (e) => {
    if (modalRef.current && !modalRef.current.contains(e.target)) {
      setShowForm(false)
    }
  }

  const handleConfirmDelete = () => {
    if (!deleteTarget) return
    const name = deleteTarget.name
    deleteSubscription(deleteTarget.id)
    toast.success(`🗑️ "${name}" eliminato`)
    setDeleteTarget(null)
    if (detailTarget?.id === deleteTarget.id) setDetailTarget(null)
  }

  const daysInMonth = Array.from({ length: 31 }, (_, i) => i + 1)
  const isEditing = !!editingSubscription

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <>
      <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-lg relative group">
        {/* HEADER */}
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity flex-1 min-w-0 text-left"
            aria-label={isExpanded ? 'Comprimi abbonamenti' : 'Espandi abbonamenti'}
          >
            <div className="flex items-center gap-2 min-w-0">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-[var(--accent)] shrink-0" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h3 className="text-sm font-semibold text-[var(--text-primary)] truncate">Abbonamenti</h3>
            </div>
            {hasActiveSubscriptions && (
              <span className="text-xs font-medium text-[var(--danger)] bg-[var(--danger)]/10 px-2 py-0.5 rounded-full shrink-0 tabular-nums">
                {fmt(totalMonthly)}
              </span>
            )}
            {hasActiveSubscriptions && (
              <span className="text-xs text-[var(--text-secondary)] bg-white/5 px-2 py-0.5 rounded-full shrink-0">
                {activeSubscriptions.length} {activeSubscriptions.length === 1 ? 'attivo' : 'attivi'}
              </span>
            )}
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`w-4 h-4 text-[var(--text-secondary)] transition-transform duration-300 shrink-0 ${isExpanded ? 'rotate-180' : ''}`} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
            </svg>
          </button>

          {onInfo && (
            <InfoIcon
              size="sm"
              onClick={() => onInfo({
                title: 'Abbonamenti',
                headerIcon: '🔁',
                intro: 'Traccia i tuoi **abbonamenti ricorrenti** (streaming, palestra, software) e vedi quanto pesano sul mese e sull\'anno.',
                sections: [
                  { icon: '👀', title: 'Cosa stai guardando', body: 'L\'elenco dei tuoi abbonamenti diviso in **attivi** e **in pausa**, con **importo** e **giorno di addebito**. In alto, il **totale mensile** di quelli attivi e la proiezione **annuale**.' },
                  { icon: '👆', title: 'Dettagli e modifica', body: 'Clicca su un abbonamento per aprire la **card dettaglio** con importo annualizzato, prossima data di addebito e giorni mancanti. Da lì puoi **modificare** o **eliminare** l\'abbonamento.' },
                  { icon: '➕', title: 'Come aggiungere', body: 'Clicca **"+ Aggiungi abbonamento"** per aprire il form. Puoi partire da un **preset** (Netflix, Spotify, ecc.) o scegliere **"Personalizzato"**.' },
                  { icon: '📅', title: 'Giorno di addebito', body: 'Puoi scegliere un giorno specifico (**1-31**) o **"Ultimo giorno del mese"**. Se scegli 29, 30 o 31, nei mesi più corti l\'addebito **slitta automaticamente** all\'ultimo giorno disponibile. Il form ti mostra l\'anteprima dei prossimi 6 mesi.' },
                  { icon: '🔘', title: 'Attivo / Inattivo', body: 'Il badge **Attivo/Inattivo** permette di **sospendere** un abbonamento senza eliminarlo. Gli abbonamenti in pausa restano visibili nella loro sezione dedicata, con opacità ridotta, e possono essere riattivati con un tap.' },
                  { icon: '🗑️', title: 'Eliminare', body: 'Il cestino 🗑️ elimina definitivamente l\'abbonamento, con una **conferma esplicita**. Se vuoi solo metterlo in pausa, usa il toggle **Attivo/Inattivo**.' }
                ]
              })}
              label="Informazioni sugli abbonamenti"
            />
          )}
        </div>

        {/* CONTENUTO ESPANSO */}
        {isExpanded && (
          <div className="mt-4 space-y-4 animate-fade-in">
            {hasActiveSubscriptions && (
              <div className="bg-white/5 rounded-xl px-4 py-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--text-secondary)]">Totale mensile</span>
                  <span className="text-sm font-semibold text-[var(--danger)] tabular-nums">{fmt(totalMonthly)}</span>
                </div>
                <div className="flex items-center justify-between mt-0.5">
                  <span className="text-[10px] text-[var(--text-secondary)]">≈ annuale</span>
                  <span className="text-[10px] text-[var(--text-secondary)] tabular-nums">{fmt(totalYearly)}</span>
                </div>
              </div>
            )}

            {!hasSubscriptions && (
              <div className="text-center py-6">
                <div className="text-3xl mb-2" aria-hidden="true">📺</div>
                <p className="text-sm font-medium text-[var(--text-primary)] mb-1">Nessun abbonamento</p>
                <p className="text-xs text-[var(--text-secondary)] mb-3">Aggiungi il tuo primo servizio ricorrente</p>
                <button onClick={handleCustomAdd} className="inline-flex items-center gap-1.5 text-xs font-medium bg-[var(--accent)] text-[var(--bg-primary)] px-4 py-2 rounded-full hover:bg-[var(--accent-hover)] transition-colors active:scale-95">
                  <span aria-hidden="true">+</span> Aggiungi abbonamento
                </button>
              </div>
            )}

            {hasSubscriptions && (
              <div className="space-y-4">
                {activeSubscriptions.length > 0 && (
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5 px-1">
                      Attivi ({activeSubscriptions.length})
                    </p>
                    <div className="space-y-2">
                      {activeSubscriptions.map(sub => (
                        <SubscriptionRow
                          key={sub.id}
                          sub={sub}
                          fmt={fmt}
                          onToggle={() => toggleSubscription(sub.id)}
                          onOpenDetail={() => handleOpenDetail(sub)}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {inactiveSubscriptions.length > 0 && (
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5 px-1 flex items-center gap-1.5">
                      <span>⏸️</span> In pausa ({inactiveSubscriptions.length})
                    </p>
                    <div className="space-y-2">
                      {inactiveSubscriptions.map(sub => (
                        <SubscriptionRow
                          key={sub.id}
                          sub={sub}
                          fmt={fmt}
                          onToggle={() => toggleSubscription(sub.id)}
                          onOpenDetail={() => handleOpenDetail(sub)}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {activeSubscriptions.length === 0 && inactiveSubscriptions.length > 0 && (
                  <div className="bg-[var(--accent)]/5 border border-[var(--accent)]/20 rounded-xl px-3 py-2 text-center">
                    <p className="text-[10px] text-[var(--text-secondary)]">
                      💡 Tutti i tuoi abbonamenti sono <strong className="text-[var(--text-primary)]">in pausa</strong>. Tocca il badge <strong className="text-[var(--success)]">Inattivo</strong> su uno di essi per riattivarlo.
                    </p>
                  </div>
                )}
              </div>
            )}

            {hasSubscriptions && (
              <div className="border-t border-[var(--border)] pt-3">
                <button onClick={handleCustomAdd} className="w-full flex items-center justify-center gap-2 text-sm font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors py-2 rounded-xl hover:bg-[var(--accent)]/5">
                  <span className="text-lg" aria-hidden="true">+</span> Aggiungi abbonamento
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* CARD DETTAGLIO */}
      {detailTarget && createPortal(
        <SubscriptionDetailModal
          sub={detailTarget}
          fmt={fmt}
          onClose={() => setDetailTarget(null)}
          onEdit={() => handleEdit(detailTarget)}
          onDelete={() => {
            setDeleteTarget(detailTarget)
            setDetailTarget(null)
          }}
        />,
        document.body
      )}

      {/* FORM (nuovo / modifica) */}
      {showForm && createPortal(
          <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4" onClick={handleOverlayClick}>          <div
            ref={modalRef}
            className="w-full max-w-full sm:max-w-md bg-[var(--bg-secondary)] border border-[var(--border)] rounded-3xl shadow-2xl max-h-[88vh] max-h-[88dvh] flex flex-col overflow-hidden animate-zoom-in"
          >
            <div className="flex flex-col flex-1 min-h-0 p-4 sm:p-6 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-6">
              <div className="flex justify-between items-center mb-4 shrink-0">
                <h3 className="text-lg font-bold text-[var(--text-primary)]">
                  {isEditing ? `Modifica ${editingSubscription.name}` : selectedPreset ? `Aggiungi ${selectedPreset.name}` : 'Nuovo abbonamento'}
                </h3>
                <button onClick={() => setShowForm(false)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-2xl leading-none p-1 shrink-0" aria-label="Chiudi form">
                  &times;
                </button>
              </div>

              {!selectedPreset && !isEditing && (
                <div className="mb-4 shrink-0">
                  <p className="text-xs text-[var(--text-secondary)] mb-2">Scegli un servizio o crea personalizzato</p>
                  <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                    {PRESET_SUBSCRIPTIONS.map(preset => (
                      <button
                        key={preset.name}
                        onClick={() => handlePresetSelect(preset)}
                        className="flex flex-col items-center gap-1 p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors active:scale-95"
                        aria-label={`Aggiungi ${preset.name}`}
                      >
                        <span className="text-xl" aria-hidden="true">{preset.icon}</span>
                        <span className="text-[9px] text-[var(--text-secondary)] truncate w-full text-center">{preset.name}</span>
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 text-center">
                    <button onClick={handleCustomAdd} className="text-xs text-[var(--accent)] hover:text-[var(--accent-hover)] font-medium">
                      Personalizzato →
                    </button>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
                {selectedPreset && !isEditing && (
                  <button
                    type="button"
                    onClick={() => { setSelectedPreset(null); setFormData({ name: '', icon: '', color: '#607D8B', amount: '', next_billing_day: 1 }) }}
                    className="text-[10px] text-[var(--accent)] hover:text-[var(--accent-hover)] font-medium flex items-center gap-1"
                  >
                    ← Torna ai preset
                  </button>
                )}

                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">Nome</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-white/5 border border-[var(--border)] rounded-xl px-4 py-2.5 text-[var(--text-primary)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
                    required
                    placeholder="Es. Netflix"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[var(--text-secondary)] mb-1">Importo (€)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                      className="w-full bg-white/5 border border-[var(--border)] rounded-xl px-4 py-2.5 text-[var(--text-primary)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
                      required
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[var(--text-secondary)] mb-1">Giorno addebito</label>
                    <select
                      value={formData.next_billing_day}
                      onChange={(e) => {
                        const v = e.target.value
                        setFormData({
                          ...formData,
                          next_billing_day: v === String(LAST_DAY_OF_MONTH) ? LAST_DAY_OF_MONTH : parseInt(v)
                        })
                      }}
                      className="w-full bg-white/5 border border-[var(--border)] rounded-xl px-4 py-2.5 text-[var(--text-primary)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
                    >
                      <option value={LAST_DAY_OF_MONTH}>🔚 Ultimo del mese</option>
                      {daysInMonth.map(day => (
                        <option key={day} value={day}>{day}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {billingPreview && (
                  <div className="bg-[var(--warning)]/10 border border-[var(--warning)]/30 rounded-xl px-3 py-2.5 space-y-2">
                    <p className="text-[10px] font-medium text-[var(--warning)] flex items-center gap-1.5">
                      ⚠️ Il giorno <strong>{formData.next_billing_day}</strong> non esiste in tutti i mesi
                    </p>
                    <p className="text-[10px] text-[var(--warning)]/80 leading-relaxed">Nei mesi più corti slitta all'ultimo giorno disponibile:</p>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {billingPreview.map(m => (
                        <span key={m.label} className={`text-[9px] px-1.5 py-0.5 rounded-full tabular-nums ${m.wasShifted ? 'bg-[var(--warning)]/25 text-[var(--warning)] font-bold' : 'bg-white/5 text-[var(--text-secondary)]'}`}>
                          {m.label}: {m.effectiveDay}
                        </span>
                      ))}
                    </div>
                    <p className="text-[9px] text-[var(--text-secondary)] italic pt-0.5">💡 Scegli "Ultimo del mese" per non pensarci più.</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[var(--text-secondary)] mb-1">Icona</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={formData.icon}
                        onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                        className="flex-1 min-w-0 bg-white/5 border border-[var(--border)] rounded-xl px-3 py-2.5 text-[var(--text-primary)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50 text-center"
                        placeholder="🎬"
                        maxLength="2"
                      />
                      {formData.icon && <span className="text-2xl shrink-0">{formData.icon}</span>}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[var(--text-secondary)] mb-1">Colore</label>
                    <input
                      type="color"
                      value={formData.color}
                      onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                      className="w-full h-11 rounded-xl cursor-pointer border-2 border-[var(--border)] bg-transparent p-1 hover:border-[var(--accent)] transition-colors"
                      aria-label="Scegli colore abbonamento"
                    />
                  </div>
                </div>
              </form>

              <div className="flex gap-2 mt-3 pt-3 border-t border-[var(--border)] shrink-0">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 px-4 py-2.5 rounded-full text-sm font-medium bg-white/5 text-[var(--text-primary)] hover:bg-white/10 transition-colors"
                >
                  Annulla
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="flex-1 px-4 py-2.5 rounded-full text-sm font-medium bg-[var(--accent)] text-[var(--bg-primary)] hover:bg-[var(--accent-hover)] transition-colors"
                >
                  {isEditing ? '💾 Salva modifiche' : 'Salva'}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* CONFERMA ELIMINAZIONE */}
      {deleteTarget && createPortal(
        <ConfirmDeleteModal
          name={deleteTarget.name}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />,
        document.body
      )}
    </>
  )
}