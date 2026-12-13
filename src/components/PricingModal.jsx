// 📁 components/PricingModal.jsx
import { useState } from 'react'

const PLANS = {
  free: {
    id: 'free',
    name: 'Free',
    icon: '🆓',
    price: '0',
    period: '/mese',
    badge: null,
    features: [
      { name: 'Transazioni', included: true, limit: '50/mese' },
      { name: 'Categorie', included: true, limit: 'Solo predefinite' },
      { name: 'Budget mensili', included: true, limit: '3 categorie' },
      { name: 'Obiettivi di risparmio', included: true, limit: '2 obiettivi' },
      { name: 'Abbonamenti', included: true, limit: '3 attivi' },
      { name: 'Dashboard', included: true, limit: 'Layout fisso' },
      { name: 'Tema chiaro/scuro', included: true, limit: null },
      { name: 'Privacy mode', included: true, limit: null },
      { name: 'Backup JSON', included: true, limit: 'Manuale' },
      { name: 'Esporta CSV e PDF', included: false, limit: null },
      { name: 'Importa/Esporta JSON', included: false, limit: null },
      { name: 'Grafici avanzati', included: false, limit: null },
    ],
    isCurrent: false,
  },
  plus: {
    id: 'plus',
    name: 'Plus',
    icon: '⭐',
    price: '2,99',
    period: '/mese',
    badge: 'PIÙ POPOLARE',
    features: [
      { name: 'Transazioni', included: true, limit: 'Illimitate' },
      { name: 'Categorie', included: true, limit: 'Illimitate + personalizzabili' },
      { name: 'Budget mensili', included: true, limit: 'Illimitate' },
      { name: 'Obiettivi di risparmio', included: true, limit: 'Illimitati' },
      { name: 'Abbonamenti', included: true, limit: 'Illimitati' },
      { name: 'Dashboard', included: true, limit: 'Riordinabile (drag&drop)' },
      { name: 'Tema chiaro/scuro', included: true, limit: null },
      { name: 'Privacy mode', included: true, limit: null },
      { name: 'Backup JSON', included: true, limit: 'Automatico settimanale' },
      { name: 'Esporta CSV', included: true, limit: null },
      { name: 'Esporta PDF', included: true, limit: null },
      { name: 'Importa JSON', included: true, limit: null },
      { name: 'Grafici avanzati', included: true, limit: null },
      { name: 'Supporto', included: true, limit: 'Email (48h)' },
    ],
    isCurrent: false,
  },
  premium: {
    id: 'premium',
    name: 'Premium',
    icon: '👑',
    price: '4,99',
    period: '/mese',
    badge: 'PIÙ COMPLETO',
    features: [
      { name: 'Transazioni', included: true, limit: 'Illimitate' },
      { name: 'Categorie', included: true, limit: 'Intelligenti (suggerimenti IA)' },
      { name: 'Budget mensili', included: true, limit: 'Illimitate' },
      { name: 'Obiettivi di risparmio', included: true, limit: 'Avanzati (sotto-obiettivi)' },
      { name: 'Abbonamenti', included: true, limit: 'Illimitati' },
      { name: 'Dashboard', included: true, limit: 'Riordinabile (drag&drop)' },
      { name: 'Tema chiaro/scuro', included: true, limit: null },
      { name: 'Privacy mode', included: true, limit: null },
      { name: 'Backup JSON', included: true, limit: 'Storico completo' },
      { name: 'Esporta CSV', included: true, limit: null },
      { name: 'Esporta PDF', included: true, limit: 'Template personalizzati' },
      { name: 'Importa JSON', included: true, limit: null },
      { name: 'Grafici avanzati', included: true, limit: 'Tutti + predittivi' },
      { name: 'Supporto', included: true, limit: 'Prioritario (24h)' },
    ],
    isCurrent: true,
  },
}

export default function PricingModal({ onClose }) {
  const [selectedPlan, setSelectedPlan] = useState('premium')
  const [isAnnual, setIsAnnual] = useState(false)
  const [inviteMessage, setInviteMessage] = useState('')

  const handleSelectPlan = (planId) => {
    setSelectedPlan(planId)
  }

  const handleUpgrade = (planId) => {
    const planName = PLANS[planId].name
    alert(`✅ Hai scelto il piano ${planName}!\n\nQuesta è una simulazione. In futuro sarà integrato con un sistema di pagamento reale.`)
    onClose()
  }

  const getAnnualPrice = (monthlyPrice) => {
    const numericPrice = parseFloat(monthlyPrice.replace(',', '.'))
    const annualPrice = numericPrice * 12 * 0.8
    return annualPrice.toFixed(2).replace('.', ',')
  }

  const handleInviteFriend = async () => {
    const shareData = {
      title: 'Fin.Io - Gestione Finanze Personali',
      text: '📊 Scopri Fin.Io, l\'app per gestire le tue finanze in modo semplice e intuitivo!\n\n✅ Transazioni illimitate\n✅ Budget personalizzati\n✅ Obiettivi di risparmio\n✅ Abbonamenti\n✅ E molto altro!\n\nProvala ora:',
      url: window.location.origin
    }

    if (navigator.share) {
      try {
        await navigator.share(shareData)
        return
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Errore condivisione:', error)
        }
        return
      }
    }

    try {
      await navigator.clipboard.writeText(
        `📊 Fin.Io - Gestione Finanze Personali\n\n` +
        `Scopri l'app per gestire le tue finanze in modo semplice e intuitivo!\n\n` +
        `✅ Transazioni illimitate\n✅ Budget personalizzati\n✅ Obiettivi di risparmio\n✅ Abbonamenti\n✅ E molto altro!\n\n` +
        `Provala ora: ${window.location.origin}`
      )
      setInviteMessage('✅ Link copiato negli appunti!')
      setTimeout(() => setInviteMessage(''), 3000)
    } catch (error) {
      alert('📋 Copia questo link e condividilo con i tuoi amici:\n\n' + window.location.origin)
    }
  }

  return (
    <div 
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-start sm:items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-6xl bg-[var(--bg-secondary)] border border-[var(--border)] rounded-3xl p-4 sm:p-6 shadow-2xl max-h-[95vh] overflow-y-auto animate-zoom-in pb-28 sm:pb-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-[var(--text-primary)]">Scegli il tuo piano</h2>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              {isAnnual ? 'Fatturazione annuale (risparmi il 20%)' : 'Fatturazione mensile'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 w-full sm:w-auto">
            <div className="flex items-center gap-2">
              <span className={`text-xs ${!isAnnual ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'}`}>
                Mensile
              </span>
              <button
                onClick={() => setIsAnnual(!isAnnual)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  isAnnual ? 'bg-[var(--accent)]' : 'bg-[var(--border)]'
                }`}
                aria-label={isAnnual ? 'Passa a fatturazione mensile' : 'Passa a fatturazione annuale'}
                role="switch"
                aria-checked={isAnnual}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    isAnnual ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
              <span className={`text-xs ${isAnnual ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'}`}>
                Annuale <span className="text-[var(--success)]">-20%</span>
              </span>
            </div>
            <button 
              onClick={onClose} 
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-2xl leading-none ml-auto sm:ml-0"
              aria-label="Chiudi piani"
            >
              &times;
            </button>
          </div>
        </div>

        {/* Piani */}
        <div 
          className="flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-4 overflow-x-auto sm:overflow-visible snap-x snap-mandatory px-1 sm:px-0 pb-2 sm:pb-0 scrollbar-hide"
          style={{ 
            scrollbarWidth: 'none', 
            msOverflowStyle: 'none',
            WebkitOverflowScrolling: 'touch'
          }}
        >
          {Object.values(PLANS).map((plan) => {
            const isSelected = selectedPlan === plan.id
            const isCurrent = plan.isCurrent
            const isPopular = plan.badge === 'PIÙ POPOLARE'
            const displayPrice = isAnnual 
              ? `€${getAnnualPrice(plan.price)}` 
              : `€${plan.price}`
            const displayPeriod = isAnnual ? '/anno' : plan.period
            const isFree = plan.id === 'free'

            return (
              <div
                key={plan.id}
                className="min-w-[280px] sm:min-w-0 snap-start sm:snap-none flex-1 sm:flex-none bg-white/5 border rounded-2xl p-5 text-center transition-all hover:shadow-xl"
                style={{
                  borderColor: isSelected 
                    ? 'var(--accent)' 
                    : isPopular 
                      ? 'var(--accent)' 
                      : 'var(--border)',
                  borderWidth: isSelected || isPopular ? '2px' : '1px',
                  boxShadow: isSelected ? '0 0 20px rgba(212, 148, 43, 0.15)' : 'none',
                }}
                onClick={() => handleSelectPlan(plan.id)}
              >
                {plan.badge && (
                  <div className={`inline-block px-3 py-1 rounded-full text-xs font-bold mb-3 ${
                    isPopular 
                      ? 'bg-[var(--accent)] text-[var(--bg-primary)]' 
                      : 'bg-[var(--success)]/20 text-[var(--success)]'
                  }`}>
                    {plan.badge}
                  </div>
                )}

                <div className="text-4xl mb-2" aria-hidden="true">{plan.icon}</div>
                <h3 className="text-lg font-bold text-[var(--text-primary)]">{plan.name}</h3>

                <div className="mt-2 mb-4">
                  <span className="text-3xl font-bold text-[var(--text-primary)]">{displayPrice}</span>
                  <span className="text-sm text-[var(--text-secondary)]">{displayPeriod}</span>
                </div>

                <ul className="text-sm text-[var(--text-secondary)] space-y-1.5 text-left max-h-56 overflow-y-auto pr-1">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-0.5 shrink-0" aria-hidden="true">
                        {feature.included ? '✅' : '❌'}
                      </span>
                      <span className="flex-1 text-xs sm:text-sm">
                        {feature.name}
                        {feature.limit && (
                          <span className="text-[10px] text-[var(--text-secondary)]/70 ml-1">
                            ({feature.limit})
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6">
                  {isCurrent ? (
                    <button className="w-full px-4 py-2.5 rounded-full text-sm font-medium bg-[var(--accent)]/20 text-[var(--accent)] cursor-default">
                      Piano attuale
                    </button>
                  ) : isFree ? (
                    <button className="w-full px-4 py-2.5 rounded-full text-sm font-medium bg-white/5 text-[var(--text-secondary)] cursor-default">
                      Sempre gratuito
                    </button>
                  ) : (
                    <button 
                      onClick={(e) => {
                        e.stopPropagation()
                        handleUpgrade(plan.id)
                      }}
                      className={`w-full px-4 py-2.5 rounded-full text-sm font-medium transition-colors ${
                        isPopular
                          ? 'bg-[var(--accent)] text-[var(--bg-primary)] hover:bg-[var(--accent-hover)]'
                          : 'bg-white/10 text-[var(--text-primary)] hover:bg-white/20'
                      }`}
                      aria-label={`Passa al piano ${plan.name}`}
                    >
                      {isAnnual ? `Passa a ${plan.name} (annuale)` : `Passa a ${plan.name}`}
                    </button>
                  )}
                </div>

                {!isCurrent && !isFree && (
                  <p className="text-[10px] text-[var(--text-secondary)] mt-2 opacity-60">
                    Prova gratuita di 30 giorni inclusa
                  </p>
                )}
              </div>
            )
          })}
        </div>

        {/* Sezione "Invita un amico" */}
        <div className="mt-6 pt-4 border-t border-[var(--border)]">
          <div className="flex flex-col items-center sm:flex-row sm:justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-center gap-2 text-center sm:text-left">
              <span className="text-sm font-medium text-[var(--text-primary)]">👥 Invita un amico</span>
              <span className="text-xs text-[var(--text-secondary)] opacity-60">
                Fai conoscere Fin.Io a chi vuoi
              </span>
            </div>
            <div className="flex items-center gap-3">
              {inviteMessage && (
                <span className="text-xs text-[var(--success)] animate-fade-in">
                  {inviteMessage}
                </span>
              )}
              <button
                onClick={handleInviteFriend}
                className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium bg-[var(--accent)]/20 text-[var(--accent)] hover:bg-[var(--accent)]/30 transition-colors whitespace-nowrap"
                aria-label="Invita un amico"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
                </svg>
                Invita
              </button>
            </div>
          </div>
        </div>

        {/* Footer semplificato */}
        <div className="mt-4 pt-3 border-t border-[var(--border)] text-center">
          <p className="text-[10px] text-[var(--text-secondary)] opacity-50">
            * Versione dimostrativa – piani non attualmente disponibili
          </p>
        </div>
      </div>
    </div>
  )
}