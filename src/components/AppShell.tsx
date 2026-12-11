import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useInstallPrompt } from '../lib/useInstallPrompt'
import { clearSession, loadSession } from '../lib/licensing/store'
import Icon, { type IconName } from './Icon'

const navGroups: { label: string; items: { to: string; label: string; icon: IconName; end?: boolean }[] }[] = [
  {
    label: 'Cérémonies',
    items: [
      { to: '/', label: 'Accueil', icon: 'home', end: true },
      { to: '/rencontre', label: 'Rencontre', icon: 'user' },
      { to: '/conception', label: 'Conception', icon: 'edit' },
      { to: '/regie', label: 'Régie', icon: 'monitor' },
      { to: '/dossiers', label: 'Tous les dossiers', icon: 'flame' },
    ],
  },
  {
    label: 'Ressources',
    items: [
      { to: '/musique', label: 'Musique libre de droit', icon: 'music' },
      { to: '/sauvegarde', label: 'Sauvegarde', icon: 'archive' },
      { to: '/parametres', label: 'Paramètres', icon: 'settings' },
    ],
  },
]

/** Marque Céréo : flamme dans un médaillon, nom en Cormorant. */
export function Wordmark({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const big = size === 'lg'
  return (
    <span className="flex items-center gap-2.5">
      <span
        className={`flex shrink-0 items-center justify-center rounded-full border border-gold-dim/60 bg-gold-soft text-gold ${
          big ? 'h-11 w-11' : 'h-8 w-8'
        }`}
      >
        <Icon name="flame" className={big ? 'h-5 w-5' : 'h-4 w-4'} />
      </span>
      <span className={`font-display leading-none tracking-wide text-fg ${big ? 'text-3xl' : 'text-2xl'}`}>Céréo</span>
    </span>
  )
}

function handleLogout() {
  clearSession()
  window.location.reload()
}

export default function AppShell() {
  const { canInstall, showIosHint, promptInstall } = useInstallPrompt()
  const session = loadSession()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  // Protection du stockage et sauvegarde automatique quotidienne (si un dossier est choisi).
  useEffect(() => {
    const tick = () =>
      import('../lib/autoBackup')
        .then((m) => m.protectStorage().then(() => m.runAutoBackup()))
        .catch(() => {})
    tick()
    const timer = setInterval(tick, 3 * 3_600_000)
    return () => clearInterval(timer)
  }, [])

  // Sur téléphone, le menu se referme dès qu'on change de page.
  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  return (
    <div className="flex h-dvh w-screen overflow-hidden text-fg">
      {/* Barre du haut, téléphone et petite tablette */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-ink/90 px-4 backdrop-blur md:hidden">
        <Wordmark />
        <button
          onClick={() => setMenuOpen(true)}
          aria-label="Ouvrir le menu"
          aria-expanded={menuOpen}
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-line text-fg"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
          </svg>
        </button>
      </header>
      {menuOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden" onClick={() => setMenuOpen(false)} aria-hidden="true" />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 shrink-0 flex-col border-r border-line bg-panel transition-transform duration-300 md:static md:w-64 md:translate-x-0 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 pb-5 pt-6">
          <div>
            <Wordmark />
            <p className="mt-2 text-[11px] font-medium uppercase tracking-[0.18em] text-muted">Cérémonies funéraires</p>
          </div>
          <button
            onClick={() => setMenuOpen(false)}
            aria-label="Fermer le menu"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:text-fg md:hidden"
          >
            ✕
          </button>
        </div>
        <div className="rule-gold mx-5" />
        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Navigation principale">
          {navGroups.map((group) => (
            <div key={group.label} className="mb-5">
              <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-[0.16em] text-muted/70">{group.label}</p>
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `group relative flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm ${
                        isActive ? 'bg-gold-soft font-medium text-fg' : 'text-muted hover:bg-panel-2 hover:text-fg'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-gold" aria-hidden="true" />}
                        <Icon name={item.icon} className={`h-4 w-4 shrink-0 ${isActive ? 'text-gold' : 'text-muted group-hover:text-fg'}`} />
                        {item.label}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="border-t border-line p-4">
          {canInstall && (
            <button
              onClick={promptInstall}
              className="mb-3 min-h-10 w-full rounded-lg border border-gold-dim/70 px-3 text-sm font-medium text-gold hover:bg-gold-soft"
            >
              Installer l'application
            </button>
          )}
          {showIosHint && (
            <p className="mb-3 text-xs text-muted">Pour l'installer : icône Partager de Safari → « Sur l'écran d'accueil ».</p>
          )}
          <p className="flex items-center gap-2 text-xs text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-sage" aria-hidden="true" />
            Fonctionne hors connexion
          </p>
          {session && (
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
              <span className="flex min-w-0 items-center gap-2" title={session.username}>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold-dim/50 bg-gold-soft text-xs font-semibold text-gold">
                  {session.username.slice(0, 1).toUpperCase()}
                </span>
                <span className="truncate text-sm text-fg">{session.username}</span>
              </span>
              <button onClick={handleLogout} className="shrink-0 text-xs text-muted hover:text-fg">
                Déconnexion
              </button>
            </div>
          )}
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto pt-14 md:pt-0">
        <div key={location.pathname} className="page-enter">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
