/**
 * Remise à zéro de tous les postes, décidée par l'éditeur : à la première ouverture d'une
 * version qui porte un nouveau numéro de remise à zéro, Céréo efface tout ce qu'il a
 * enregistré sur l'appareil (licence, comptes, dossiers, photos, musiques, vidéos,
 * réglages, sauvegarde automatique) puis repart de l'écran d'activation.
 *
 * Changer RESET_EPOCH relance une remise à zéro générale : à n'utiliser qu'en connaissance
 * de cause.
 */
export const RESET_EPOCH = '2026-12-11'

const EPOCH_KEY = 'cereo-reset-epoch'
const DATABASES = ['ceremonia', 'cereo-auto-backup']

function deleteDatabase(name: string): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.deleteDatabase(name)
      req.onsuccess = () => resolve(true)
      req.onerror = () => resolve(false)
      // Un autre onglet Céréo garde la base ouverte : l'effacement attend sa fermeture.
      req.onblocked = () => setTimeout(() => resolve(false), 4000)
    } catch {
      resolve(false)
    }
  })
}

/** Remise à zéro si ce poste ne l'a pas encore faite. Renvoie false si elle reste à finir. */
export async function resetDeviceIfNeeded(): Promise<boolean> {
  let done: string | null = null
  try {
    done = localStorage.getItem(EPOCH_KEY)
  } catch {
    return true // stockage inaccessible (navigation privée) : rien d'enregistré à effacer
  }
  if (done === RESET_EPOCH) return true

  const results = await Promise.all(DATABASES.map(deleteDatabase))
  if (results.includes(false)) return false
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('cerema-') || key.startsWith('cereo-')) localStorage.removeItem(key)
    }
    sessionStorage.clear()
    localStorage.setItem(EPOCH_KEY, RESET_EPOCH)
  } catch {
    // rien de plus à faire : la remise à zéro sera retentée à la prochaine ouverture
  }
  return true
}
