import { useCallback, useEffect, useState } from 'react'
import { Wordmark } from '../components/AppShell'
import { Link } from 'react-router-dom'
import { serviceEndpoint } from '../lib/serviceAuth'

interface Licence {
  id: string
  customer: string
  seats: number
  issuedAt: number
  expiresAt?: number
  token: string
  revoked: boolean
  aiUsedThisMonth: number
}

const SESSION_KEY = 'cereo-admin-password'
const durations: [string, number | null][] = [
  ['1 mois (essai)', 1],
  ['3 mois', 3],
  ['6 mois', 6],
  ['12 mois', 12],
  ['24 mois', 24],
  ['Sans fin', null],
]
const day = (t: number) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
const field =
  'min-h-12 w-full rounded-lg border border-line bg-panel-2 px-3 text-base text-fg outline-none focus:border-gold-dim'

function status(l: Licence): [string, string] {
  if (l.revoked) return ['Suspendue', 'text-danger']
  if (l.expiresAt && l.expiresAt < Date.now()) return ['Expirée', 'text-muted']
  return ['Active', 'text-gold']
}

/**
 * Console administrateur de l'éditeur : créer la licence d'une agence, retrouver sa clé,
 * la suspendre ou la rétablir. Le mot de passe n'est gardé que le temps de l'onglet.
 */
export default function Admin() {
  const [password, setPassword] = useState(() => {
    try {
      return sessionStorage.getItem(SESSION_KEY) ?? ''
    } catch {
      return ''
    }
  })
  const [input, setInput] = useState('')
  const [licences, setLicences] = useState<Licence[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [customer, setCustomer] = useState('')
  const [seats, setSeats] = useState(1)
  const [months, setMonths] = useState<number | null>(1)
  const [created, setCreated] = useState<Licence | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  const call = useCallback(
    async (path: string, init: RequestInit = {}, pass = password) => {
      const endpoint = serviceEndpoint()
      if (!endpoint) throw new Error("Service en ligne non configuré dans cette version de Céréo.")
      const res = await fetch(`${endpoint}${path}`, {
        ...init,
        headers: { 'Content-Type': 'application/json', 'X-Admin-Password': pass },
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string } & Record<string, unknown>
      if (!res.ok) {
        const err = new Error(data.error ?? `Erreur du service (${res.status}).`)
        ;(err as Error & { status?: number }).status = res.status
        throw err
      }
      return data
    },
    [password],
  )

  const load = useCallback(
    async (pass = password) => {
      setError(null)
      try {
        const data = await call('/admin/licences', {}, pass)
        setLicences(data.licences as Licence[])
        return true
      } catch (e) {
        setError((e as Error).message)
        if ((e as Error & { status?: number }).status === 401) {
          setPassword('')
          try {
            sessionStorage.removeItem(SESSION_KEY)
          } catch {
            // rien à faire
          }
        }
        return false
      }
    },
    [call, password],
  )

  useEffect(() => {
    if (password) load()
    // chargement initial seulement
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function login() {
    setBusy(true)
    if (await load(input)) {
      setPassword(input)
      try {
        sessionStorage.setItem(SESSION_KEY, input)
      } catch {
        // le mot de passe sera redemandé au prochain chargement
      }
      setInput('')
    }
    setBusy(false)
  }

  function logout() {
    setPassword('')
    setLicences(null)
    try {
      sessionStorage.removeItem(SESSION_KEY)
    } catch {
      // rien à faire
    }
  }

  async function create() {
    setBusy(true)
    setError(null)
    try {
      const data = await call('/admin/licences', { method: 'POST', body: JSON.stringify({ customer, seats, months }) })
      setCreated({ ...(data.licence as Licence), revoked: false, aiUsedThisMonth: 0 })
      setCustomer('')
      await load()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function toggle(l: Licence) {
    if (!l.revoked && !confirm(`Suspendre la licence de ${l.customer} ? L'IA et le lien famille s'arrêtent tout de suite pour cette agence.`)) return
    setBusy(true)
    try {
      await call(`/admin/licences/${l.id}/${l.revoked ? 'restore' : 'revoke'}`, { method: 'POST' })
      await load()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function copy(l: Licence) {
    try {
      await navigator.clipboard.writeText(l.token)
      setCopied(l.id)
      setTimeout(() => setCopied(null), 2500)
    } catch {
      setError('Copie impossible : sélectionnez la clé et copiez-la à la main.')
    }
  }

  async function share(l: Licence) {
    const appUrl = `${window.location.origin}${window.location.pathname}`
    const text = `Bonjour,\n\nVoici votre clé d'activation Céréo pour ${l.customer} :\n\n${l.token}\n\nOuvrez ${appUrl} , collez la clé, puis créez votre identifiant.\n`
    if (navigator.share) {
      await navigator.share({ title: 'Votre clé Céréo', text }).catch(() => {})
    } else {
      window.location.href = `mailto:?subject=${encodeURIComponent('Votre clé Céréo')}&body=${encodeURIComponent(text)}`
    }
  }

  const keyActions = (l: Licence) => (
    <div className="mt-3 grid grid-cols-2 gap-2">
      <button onClick={() => copy(l)} className="min-h-11 rounded-lg border border-line text-sm text-fg hover:border-gold-dim">
        {copied === l.id ? 'Copiée ✓' : 'Copier la clé'}
      </button>
      <button onClick={() => share(l)} className="min-h-11 rounded-lg border border-line text-sm text-fg hover:border-gold-dim">
        Envoyer
      </button>
    </div>
  )

  return (
    <div className="min-h-dvh px-5 py-8 text-fg">
      <div className="mx-auto max-w-xl">
        <div className="flex items-center justify-between">
          <Link to="/">
            <Wordmark />
          </Link>
          {password && (
            <button onClick={logout} className="text-sm text-muted hover:text-fg">
              Se déconnecter
            </button>
          )}
        </div>
        <h1 className="mt-8 font-display text-5xl">Administration</h1>

        {error && <p className="mt-4 rounded-lg border border-danger px-3 py-2 text-sm text-danger">{error}</p>}

        {!password ? (
          <form
            className="mt-6 space-y-3"
            onSubmit={(e) => {
              e.preventDefault()
              login()
            }}
          >
            <label htmlFor="admin-password" className="block text-sm text-muted">
              Mot de passe administrateur
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className={field}
            />
            <button
              type="submit"
              disabled={busy || !input}
              className="min-h-12 w-full rounded-lg bg-gold font-semibold text-ink disabled:opacity-50"
            >
              {busy ? 'Vérification…' : 'Entrer'}
            </button>
          </form>
        ) : (
          <>
            <section className="mt-6 rounded-xl border border-line bg-panel p-4">
              <h2 className="text-lg font-semibold">Nouvelle licence</h2>
              <div className="mt-3 space-y-3">
                <label className="block text-sm text-muted">
                  Agence ou client
                  <input
                    value={customer}
                    onChange={(e) => setCustomer(e.target.value)}
                    placeholder="Pompes funèbres Martin"
                    className={`mt-1 ${field}`}
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-sm text-muted">
                    Postes
                    <select value={seats} onChange={(e) => setSeats(Number(e.target.value))} className={`mt-1 ${field}`}>
                      {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm text-muted">
                    Durée
                    <select
                      value={months === null ? 'none' : String(months)}
                      onChange={(e) => setMonths(e.target.value === 'none' ? null : Number(e.target.value))}
                      className={`mt-1 ${field}`}
                    >
                      {durations.map(([label, m]) => (
                        <option key={label} value={m === null ? 'none' : String(m)}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <button
                  onClick={create}
                  disabled={busy || !customer.trim()}
                  className="min-h-12 w-full rounded-lg bg-gold font-semibold text-ink disabled:opacity-50"
                >
                  {busy ? 'Création…' : 'Créer la licence'}
                </button>
              </div>
              {created && (
                <div className="mt-4 rounded-lg border border-gold-dim bg-panel-2 p-3">
                  <p className="text-sm font-medium text-gold">Licence créée pour {created.customer}</p>
                  <p className="mt-2 break-all font-mono text-xs text-fg">{created.token}</p>
                  {keyActions(created)}
                </div>
              )}
            </section>

            <section className="mt-6">
              <h2 className="text-lg font-semibold">Licences ({licences?.length ?? 0})</h2>
              {licences?.length === 0 && <p className="mt-2 text-sm text-muted">Aucune licence pour l'instant.</p>}
              <ul className="mt-3 space-y-3">
                {licences?.map((l) => {
                  const [label, color] = status(l)
                  return (
                    <li key={l.id} className="rounded-xl border border-line bg-panel p-4">
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-medium">{l.customer}</p>
                        <span className={`text-sm font-medium ${color}`}>{label}</span>
                      </div>
                      <p className="mt-1 text-sm text-muted">
                        {l.seats} poste{l.seats > 1 ? 's' : ''} · {l.expiresAt ? `jusqu'au ${day(l.expiresAt)}` : 'sans fin'} · créée
                        le {day(l.issuedAt)}
                      </p>
                      <p className="mt-1 text-sm text-muted">
                        IA ce mois-ci : {l.aiUsedThisMonth} / {150 * l.seats} rédactions
                      </p>
                      {keyActions(l)}
                      <button
                        onClick={() => toggle(l)}
                        disabled={busy}
                        className={`mt-2 min-h-11 w-full rounded-lg border text-sm disabled:opacity-50 ${
                          l.revoked ? 'border-gold-dim text-gold' : 'border-line text-muted hover:border-danger hover:text-danger'
                        }`}
                      >
                        {l.revoked ? 'Rétablir' : 'Suspendre'}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          </>
        )}
      </div>
    </div>
  )
}
