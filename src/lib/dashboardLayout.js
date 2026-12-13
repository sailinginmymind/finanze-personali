import { supabase } from './supabase'

/**
 * Recupera il layout salvato per l'utente corrente
 * @returns {Promise<string[]|null>} - Array di ID delle card o null se non trovato
 */
export async function getDashboardLayout() {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null

    const { data, error } = await supabase
      .from('dashboard_layout')
      .select('layout')
      .eq('user_id', user.id)
      .maybeSingle() // 👈 usa maybeSingle invece di single

    if (error) {
      console.error('Errore nel recupero del layout:', error)
      return null
    }

    return data?.layout || null
  } catch (error) {
    console.error('Errore nel recupero del layout:', error)
    return null
  }
}

/**
 * Salva il layout per l'utente corrente (UPSERT)
 * @param {string[]} layout - Array di ID delle card
 * @returns {Promise<boolean>} - true se salvato con successo
 */
export async function saveDashboardLayout(layout) {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      console.warn('Utente non autenticato, impossibile salvare il layout')
      return false
    }

    // Usa upsert per evitare conflitti
    const { error } = await supabase
      .from('dashboard_layout')
      .upsert(
        { user_id: user.id, layout },
        { onConflict: 'user_id' } // 👈 specifica la colonna unica
      )

    if (error) {
      console.error('Errore nel salvataggio del layout:', error)
      return false
    }

    return true
  } catch (error) {
    console.error('Errore nel salvataggio del layout:', error)
    return false
  }
}