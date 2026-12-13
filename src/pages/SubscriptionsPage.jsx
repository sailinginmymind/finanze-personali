import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSubscriptions, PRESET_SUBSCRIPTIONS } from '../context/SubscriptionsContext'
import { usePrivacy } from '../context/PrivacyContext'
import { formatCurrency, maskCurrency } from '../utils/format'
import toast from 'react-hot-toast'

export default function SubscriptionsPage() {
  const { subscriptions, addSubscription, deleteSubscription, toggleSubscription } = useSubscriptions()
  const { isPrivacyEnabled } = usePrivacy()
  const navigate = useNavigate()
  const fmt = isPrivacyEnabled ? maskCurrency : formatCurrency

  const [showForm, setShowForm] = useState(false)
  const [selectedPreset, setSelectedPreset] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    icon: '📌',
    color: '#607D8B',
    amount: '',
    next_billing_day: 1,
    category: 'Altro'
  })

  const handlePresetSelect = (preset) => {
    setSelectedPreset(preset)
    setFormData({
      name: preset.name,
      icon: preset.icon,
      color: preset.color,
      amount: preset.defaultAmount > 0 ? preset.defaultAmount.toString() : '',
      next_billing_day: 1,
      category: 'Altro'
    })
    setShowForm(true)
  }

  const handleCustomAdd = () => {
    setSelectedPreset(null)
    setFormData({
      name: '',
      icon: '📌',
      color: '#607D8B',
      amount: '',
      next_billing_day: 1,
      category: 'Altro'
    })
    setShowForm(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.name || !formData.amount || parseFloat(formData.amount) <= 0) {
      toast.error('❌ Inserisci nome e importo validi')
      return
    }
    try {
      await addSubscription(formData)
      setShowForm(false)
      setSelectedPreset(null)
      toast.success(`✅ Abbonamento "${formData.name}" aggiunto con successo!`)
    } catch (error) {
      toast.error('❌ Errore durante il salvataggio')
    }
  }

  const handleDelete = async (id) => {
    if (window.confirm('Eliminare questo abbonamento?')) {
      await deleteSubscription(id)
      toast.success('🗑️ Abbonamento eliminato con successo!')
    }
  }

  const daysInMonth = Array.from({ length: 28 }, (_, i) => i + 1)

  return (
    <div className="space-y-5 pb-8">

      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
          <span>📋</span> Abbonamenti
        </h2>
        <button
          onClick={handleCustomAdd}
          className="text-xs bg-[var(--accent)]/20 text-[var(--accent)] hover:bg-[var(--accent)]/30 px-3 py-1.5 rounded-full transition-colors"
        >
          + Nuovo
        </button>
      </div>

      {/* Lista abbonamenti */}
      {subscriptions.length === 0 ? (
        <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-8 text-center shadow-lg">
          <div className="text-4xl mb-3">📭</div>
          <p className="text-sm text-[var(--text-secondary)]">
            Nessun abbonamento attivo.
            <br />
            <span className="text-xs">Scegli un servizio preimpostato o aggiungi un abbonamento personalizzato.</span>
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {subscriptions.map(sub => (
            <div
              key={sub.id}
              className={`bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 shadow-lg transition-all hover:shadow-xl hover:border-[var(--text-secondary)]/10 ${!sub.is_active ? 'opacity-50' : ''}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-lg"
                    style={{ backgroundColor: `${sub.color}25` }}
                  >
                    {sub.icon}
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-[var(--text-primary)]">{sub.name}</h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Giorno {sub.next_billing_day} del mese
                    </p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => toggleSubscription(sub.id)}
                    className={`text-xs px-2 py-0.5 rounded-full transition-colors ${sub.is_active ? 'bg-[var(--success)]/20 text-[var(--success)]' : 'bg-[var(--text-secondary)]/20 text-[var(--text-secondary)]'}`}
                  >
                    {sub.is_active ? 'Attivo' : 'Inattivo'}
                  </button>
                  <button
                    onClick={() => handleDelete(sub.id)}
                    className="text-xs text-[var(--text-secondary)] hover:text-[var(--danger)] transition-colors px-1"
                  >
                    🗑️
                  </button>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-2">
                <span className="text-xs text-[var(--text-secondary)]">Importo</span>
                <span className={`text-sm font-semibold ${sub.is_active ? 'text-[var(--danger)]' : 'text-[var(--text-secondary)]'}`}>
                  {fmt(sub.amount)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Preimpostati */}
      <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl p-4 shadow-lg">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-3">
          Servizi preimpostati
        </h3>
        <div className="flex flex-wrap gap-2">
          {PRESET_SUBSCRIPTIONS.map(preset => (
            <button
              key={preset.name}
              onClick={() => handlePresetSelect(preset)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 text-xs text-[var(--text-primary)] transition-colors border border-[var(--border)]"
            >
              <span>{preset.icon}</span>
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      {/* Form di aggiunta */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[var(--bg-secondary)] border border-[var(--border)] rounded-3xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto animate-zoom-in">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-lg font-bold text-[var(--text-primary)]">
                {selectedPreset ? `Aggiungi ${selectedPreset.name}` : 'Nuovo abbonamento'}
              </h3>
              <button
                onClick={() => setShowForm(false)}
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-2xl leading-none"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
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
                    onChange={(e) => setFormData({ ...formData, next_billing_day: parseInt(e.target.value) })}
                    className="w-full bg-white/5 border border-[var(--border)] rounded-xl px-4 py-2.5 text-[var(--text-primary)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
                  >
                    {daysInMonth.map(day => (
                      <option key={day} value={day}>{day}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">Icona</label>
                  <input
                    type="text"
                    value={formData.icon}
                    onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                    className="w-full bg-white/5 border border-[var(--border)] rounded-xl px-4 py-2.5 text-[var(--text-primary)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
                    placeholder="📌"
                    maxLength="2"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">Colore</label>
                  <input
                    type="color"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="w-full h-11 rounded-xl cursor-pointer border-2 border-[var(--border)] bg-transparent p-1 hover:border-[var(--accent)] transition-colors"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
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
                  Salva
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}