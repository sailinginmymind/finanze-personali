import { useState, useEffect, useRef } from 'react'
import { useCategories } from '../context/CategoriesContext'

const COLORS = ['#EF4444', '#F97316', '#F59E0B', '#84CC16', '#10B981', '#06B6D4', '#3B82F6', '#8B5CF6', '#EC4899', '#64748B']

export default function CategoryManager({ onClose }) {
  const { categories, addCategory, removeCategory, updateCategory, renameCategory } = useCategories()
  const [activeTab, setActiveTab] = useState('expense')
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState(COLORS[0])
  const [newEmoji, setNewEmoji] = useState('📌')
  const [showAddForm, setShowAddForm] = useState(false)
  const modalRef = useRef(null)

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  const currentList = Array.isArray(categories[activeTab]) ? categories[activeTab] : []

  const handleAdd = () => {
    const name = newName.trim()
    if (name && !currentList.some(c => c.name === name)) {
      addCategory(activeTab, name, newColor, newEmoji || '📌')
      setNewName('')
      setNewColor(COLORS[0])
      setNewEmoji('📌')
      setShowAddForm(false)
    }
  }

  const handleUpdate = (oldName, newProps) => updateCategory(activeTab, oldName, newProps)

  const handleOverlayClick = (e) => {
    if (modalRef.current && !modalRef.current.contains(e.target)) onClose()
  }

  const toggleAddForm = () => {
    if (showAddForm) {
      setNewName('')
      setNewColor(COLORS[0])
      setNewEmoji('📌')
    }
    setShowAddForm(!showAddForm)
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4" onClick={handleOverlayClick}>
      <div ref={modalRef} className="w-full max-w-4xl bg-[var(--bg-secondary)]/95 backdrop-blur-2xl border border-[var(--border)] rounded-3xl p-6 shadow-2xl max-h-[85vh] overflow-y-auto animate-zoom-in">
        
        {/* Header con pulsante Aggiungi (solo desktop) */}
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">Gestione Categorie</h2>
          <div className="flex items-center gap-3">
            {/* Pulsante Aggiungi - visibile solo su desktop - stile uniformato */}
            <button 
              onClick={toggleAddForm}
              className={`hidden md:flex items-center gap-1.5 font-medium px-4 py-2 rounded-full transition-colors text-sm ${
                showAddForm 
                  ? 'bg-white/5 text-[var(--text-primary)] hover:bg-white/10' 
                  : 'bg-[var(--accent)] text-[var(--bg-primary)] hover:bg-[var(--accent-hover)]'
              }`}
            >
              {showAddForm ? '✕ Annulla' : '+ Aggiungi'}
            </button>
            <button onClick={onClose} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-2xl leading-none" aria-label="Chiudi gestione categorie">&times;</button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-4">
          <button 
            onClick={() => setActiveTab('expense')} 
            className={`px-4 py-2.5 rounded-full text-sm font-medium transition-all ${
              activeTab === 'expense' 
                ? 'bg-[var(--danger)]/20 text-[var(--danger)]' 
                : 'bg-white/5 text-[var(--text-secondary)] hover:bg-white/10'
            }`}
            aria-label="Mostra categorie spese"
          >
            Spese
          </button>
          <button 
            onClick={() => setActiveTab('income')} 
            className={`px-4 py-2.5 rounded-full text-sm font-medium transition-all ${
              activeTab === 'income' 
                ? 'bg-[var(--success)]/20 text-[var(--success)]' 
                : 'bg-white/5 text-[var(--text-secondary)] hover:bg-white/10'
            }`}
            aria-label="Mostra categorie entrate"
          >
            Entrate
          </button>
        </div>

        {/* Layout: su mobile sempre colonna singola, su desktop condizionale */}
        <div className={`grid grid-cols-1 ${showAddForm ? 'md:grid-cols-2' : ''} gap-6 md:gap-8`}>
          
          {/* Colonna sinistra: lista categorie + form mobile */}
          <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
            {currentList.length === 0 ? (
              <div className="text-center py-8 text-[var(--text-secondary)] text-sm">
                Nessuna categoria. Aggiungine una!
              </div>
            ) : (
              currentList.map(cat => (
                <CategoryRow 
                  key={cat.name} 
                  category={cat} 
                  onDelete={() => removeCategory(activeTab, cat.name)} 
                  onUpdate={(props) => handleUpdate(cat.name, props)} 
                  onRename={(newName) => renameCategory(activeTab, cat.name, newName)} 
                />
              ))
            )}

            {/* Pulsante Aggiungi - visibile solo su mobile - stile uniformato e pillola */}
            <button 
              onClick={toggleAddForm}
              className={`w-full md:hidden flex items-center justify-center gap-2 font-medium py-3 rounded-full transition-colors text-sm ${
                showAddForm 
                  ? 'bg-white/5 text-[var(--text-primary)] hover:bg-white/10' 
                  : 'bg-[var(--accent)] text-[var(--bg-primary)] hover:bg-[var(--accent-hover)]'
              }`}
            >
              {showAddForm ? '✕ Annulla' : '+ Aggiungi categoria'}
            </button>

            {/* Form di aggiunta mobile (sotto il pulsante) */}
            {showAddForm && (
              <div className="md:hidden bg-white/5 rounded-xl p-4 space-y-3 animate-fade-in border border-[var(--border)]">
                <h3 className="text-sm font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
                  Nuova categoria
                </h3>

                <div>
                  <label className="text-xs text-[var(--text-secondary)] block mb-1">Nome</label>
                  <input 
                    type="text" 
                    placeholder="es. Trasporti" 
                    value={newName} 
                    onChange={(e) => setNewName(e.target.value)} 
                    onKeyDown={(e) => e.key === 'Enter' && handleAdd()} 
                    className="w-full bg-white/5 border border-[var(--border)] rounded-xl px-4 py-3 text-[var(--text-primary)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50" 
                    autoFocus
                  />
                </div>
                
                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="text-xs text-[var(--text-secondary)] block mb-1">Colore</label>
                    <input 
                      type="color" 
                      value={newColor} 
                      onChange={(e) => setNewColor(e.target.value)} 
                      className="w-full h-12 rounded-xl cursor-pointer border-2 border-[var(--border)] bg-transparent p-1 hover:border-[var(--accent)] transition-colors" 
                      aria-label="Scegli colore categoria"
                    />
                  </div>
                  
                  <div className="flex-1">
                    <label className="text-xs text-[var(--text-secondary)] block mb-1">Emoji</label>
                    <div className="flex gap-1.5">
                      <input 
                        type="text" 
                        value={newEmoji} 
                        onChange={(e) => setNewEmoji(e.target.value)} 
                        maxLength="2" 
                        placeholder="📌"
                        className="flex-1 bg-white/5 border border-[var(--border)] rounded-xl px-3 py-3 text-center text-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50" 
                        aria-label="Scegli emoji categoria"
                      />
                      {newEmoji && (
                        <button
                          onClick={() => setNewEmoji('')}
                          className="px-2 text-[var(--text-secondary)] hover:text-[var(--danger)] transition-colors text-sm"
                          aria-label="Cancella emoji"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                
                <button 
                  onClick={handleAdd} 
                  className="w-full bg-[var(--accent)] text-[var(--bg-primary)] hover:bg-[var(--accent-hover)] font-bold py-3 rounded-full transition-colors text-sm"
                >
                  + Aggiungi categoria
                </button>
              </div>
            )}
          </div>

          {/* Colonna destra: form di aggiunta (solo desktop, solo se showAddForm) */}
          {showAddForm && (
            <div className="hidden md:block">
              <div className="bg-white/5 rounded-xl p-4 space-y-3 animate-fade-in border border-[var(--border)]">
                <h3 className="text-sm font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
                  Nuova categoria
                </h3>

                <div>
                  <label className="text-xs text-[var(--text-secondary)] block mb-1">Nome</label>
                  <input 
                    type="text" 
                    placeholder="es. Trasporti" 
                    value={newName} 
                    onChange={(e) => setNewName(e.target.value)} 
                    onKeyDown={(e) => e.key === 'Enter' && handleAdd()} 
                    className="w-full bg-white/5 border border-[var(--border)] rounded-xl px-4 py-3 text-[var(--text-primary)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50" 
                    autoFocus
                  />
                </div>
                
                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="text-xs text-[var(--text-secondary)] block mb-1">Colore</label>
                    <input 
                      type="color" 
                      value={newColor} 
                      onChange={(e) => setNewColor(e.target.value)} 
                      className="w-full h-12 rounded-xl cursor-pointer border-2 border-[var(--border)] bg-transparent p-1 hover:border-[var(--accent)] transition-colors" 
                      aria-label="Scegli colore categoria"
                    />
                  </div>
                  
                  <div className="flex-1">
                    <label className="text-xs text-[var(--text-secondary)] block mb-1">Emoji</label>
                    <div className="flex gap-1.5">
                      <input 
                        type="text" 
                        value={newEmoji} 
                        onChange={(e) => setNewEmoji(e.target.value)} 
                        maxLength="2" 
                        placeholder="📌"
                        className="flex-1 bg-white/5 border border-[var(--border)] rounded-xl px-3 py-3 text-center text-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50" 
                        aria-label="Scegli emoji categoria"
                      />
                      {newEmoji && (
                        <button
                          onClick={() => setNewEmoji('')}
                          className="px-2 text-[var(--text-secondary)] hover:text-[var(--danger)] transition-colors text-sm"
                          aria-label="Cancella emoji"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                
                <button 
                  onClick={handleAdd} 
                  className="w-full bg-[var(--accent)] text-[var(--bg-primary)] hover:bg-[var(--accent-hover)] font-bold py-3 rounded-full transition-colors text-sm"
                >
                  + Aggiungi categoria
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function CategoryRow({ category, onDelete, onUpdate, onRename }) {
  const [editing, setEditing] = useState(false)
  const [editName, setEditName] = useState(category.name)
  const [editColor, setEditColor] = useState(category.color)
  const [editEmoji, setEditEmoji] = useState(category.emoji)

  const save = () => {
    const newName = editName.trim()
    if (newName && newName !== category.name) onRename(newName)
    onUpdate({ name: newName || category.name, color: editColor, emoji: editEmoji || '📌' })
    setEditing(false)
  }

  const cancelEdit = () => {
    setEditName(category.name)
    setEditColor(category.color)
    setEditEmoji(category.emoji)
    setEditing(false)
  }

  return (
    <div className="flex items-center justify-between bg-white/5 rounded-xl px-3 py-2.5 gap-2 hover:bg-white/10 transition-colors">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <span className="text-lg shrink-0" aria-hidden="true">{category.emoji}</span>
        <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: category.color }} aria-hidden="true" />
        
        {editing ? (
          <input 
            value={editName} 
            onChange={(e) => setEditName(e.target.value)} 
            className="bg-white/10 border border-[var(--border)] rounded-lg px-2 py-1.5 text-sm text-[var(--text-primary)] w-full max-w-[120px] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50" 
            autoFocus 
          />
        ) : (
          <span className="text-sm text-[var(--text-primary)] truncate">{category.name}</span>
        )}
      </div>
      
      <div className="flex items-center gap-1.5 shrink-0">
        {editing ? (
          <>
            <input 
              type="color" 
              value={editColor} 
              onChange={(e) => setEditColor(e.target.value)} 
              className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent p-0" 
              aria-label="Scegli colore categoria"
            />
            <input 
              type="text" 
              value={editEmoji} 
              onChange={(e) => setEditEmoji(e.target.value)} 
              maxLength="2" 
              placeholder="📌"
              className="w-7 bg-white/10 border border-[var(--border)] rounded-lg px-0.5 py-0.5 text-center text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50" 
              aria-label="Scegli emoji categoria"
            />
            <button 
              onClick={save} 
              className="text-sm text-[var(--success)] hover:text-[var(--success)]/80 p-1.5"
              aria-label="Salva modifiche categoria"
            >
              ✓
            </button>
            <button 
              onClick={cancelEdit} 
              className="text-sm text-[var(--text-secondary)] hover:text-[var(--danger)] p-1.5"
              aria-label="Annulla modifiche categoria"
            >
              ✕
            </button>
          </>
        ) : (
          <>
            <button 
              onClick={() => setEditing(true)} 
              className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] p-1.5 rounded-lg hover:bg-white/10 transition-colors"
              aria-label={`Modifica categoria ${category.name}`}
            >
              ✏️
            </button>
            <button 
              onClick={onDelete} 
              className="text-sm text-[var(--text-secondary)] hover:text-[var(--danger)] p-1.5 rounded-lg hover:bg-white/10 transition-colors"
              aria-label={`Elimina categoria ${category.name}`}
            >
              🗑️
            </button>
          </>
        )}
      </div>
    </div>
  )
}