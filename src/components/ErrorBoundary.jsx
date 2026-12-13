import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('Errore catturato da ErrorBoundary:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-screen p-4 text-center">
          <div className="text-4xl mb-4">😵</div>
          <h2 className="text-xl font-bold text-[var(--text-primary)] mb-2">Qualcosa è andato storto</h2>
          <p className="text-[var(--text-secondary)] mb-4">
            Si è verificato un errore. Prova a ricaricare la pagina.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-[var(--accent)] text-[var(--bg-primary)] rounded-full hover:bg-[var(--accent-hover)] transition-colors"
          >
            Ricarica
          </button>
        </div>
      )
    }
    return this.props.children
  }
}