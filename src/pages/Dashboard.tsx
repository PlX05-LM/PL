import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { createEmptyCeremony, type Ceremony } from '../types'
import { newId } from '../lib/ids'
import { useNavigate } from 'react-router-dom'
import Icon from '../components/Icon'
import DossierSteps from '../components/DossierSteps'
import { dossierStage, stagePath, type DossierStage } from '../lib/dossierStage'

export type DashboardModule = 'rencontre' | 'conception' | 'regie'

/** Une liste par module : seuls les dossiers arrivés à cette étape, ouverts dans ce module. */
const modules: Record<
  DashboardModule,
  { stage: DossierStage; title: string; subtitle: string; empty: string; path: (c: Ceremony) => string }
> = {
  rencontre: {
    stage: 1,
    title: 'Rencontre avec la famille',
    subtitle: "Les dossiers dont l'entretien avec la famille reste à mener ou à terminer.",
    empty: 'Aucune rencontre en attente. Créez un nouveau dossier pour commencer un entretien.',
    path: (c) => `/ceremonies/${c.id}/rencontre`,
  },
  conception: {
    stage: 2,
    title: 'Conception de la cérémonie',
    subtitle: 'Textes, déroulé, musiques et photos des cérémonies en préparation.',
    empty: 'Aucune cérémonie en écriture. Validez une rencontre pour la retrouver ici.',
    path: (c) => `/ceremonies/${c.id}`,
  },
  regie: {
    stage: 3,
    title: 'Régie de cérémonie',
    subtitle: 'Les cérémonies prêtes pour le jour J.',
    empty: 'Aucune cérémonie prête. Depuis la conception, utilisez « Envoyer en régie ».',
    path: (c) => `/ceremonies/${c.id}/live`,
  },
}

const typeLabels: Record<Ceremony['ceremonyType'], string> = {
  obseques: 'Obsèques',
  creation: 'Crémation',
  inhumation: 'Inhumation',
  hommage: 'Hommage / recueillement',
  autre: 'Autre',
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return iso
  }
}

export default function Dashboard({ module }: { module?: DashboardModule }) {
  const config = module ? modules[module] : undefined
  const allCeremonies =
    useLiveQuery(() => db.ceremonies.orderBy('date').reverse().toArray(), []) ??
    ([] as Ceremony[])
  const ceremonies = config
    ? allCeremonies.filter((c) => dossierStage(c) === config.stage)
    : allCeremonies
  const tracks = useLiveQuery(() => db.tracks.toArray(), []) ?? []
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)

  async function handleCreate() {
    setCreating(true)
    const ceremony = createEmptyCeremony(newId())
    await db.ceremonies.add(ceremony)
    setCreating(false)
    navigate(`/ceremonies/${ceremony.id}/rencontre`)
  }

  async function handleDelete(id: string) {
    if (!confirm('Supprimer définitivement cette cérémonie, ainsi que ses photos, vidéos et musiques importées ?'))
      return
    await db.photos.where('ceremonyId').equals(id).delete()
    await db.videos.where('ceremonyId').equals(id).delete()
    await db.tracks.where('ceremonyId').equals(id).delete()
    await db.ceremonies.delete(id)
  }

  async function handleExportPdf(c: Ceremony) {
    const { exportCeremonyPdf } = await import('../lib/exportPdf')
    exportCeremonyPdf(c, tracks)
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 md:px-10 md:py-12">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="font-display text-4xl text-fg">{config?.title ?? 'Tous les dossiers'}</h2>
            {ceremonies.length > 0 && (
              <span className="animate-fade-in-up rounded-full border border-line bg-panel px-2.5 py-0.5 text-xs text-muted">
                {ceremonies.length}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-muted">
            {config?.subtitle ?? 'Préparez, organisez et pilotez chaque cérémonie de A à Z.'}
          </p>
        </div>
        <button
          onClick={handleCreate}
          disabled={creating}
          className="group rounded-md bg-gold px-4 py-2 text-sm font-medium text-ink transition-all duration-200 hover:bg-gold-dim hover:shadow-lg hover:shadow-gold/20 active:scale-95 disabled:opacity-60"
        >
          <span className="mr-1 inline-block transition-transform duration-200 group-hover:rotate-90">
            +
          </span>
          Nouveau dossier
        </button>
      </div>

      {ceremonies.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line p-12 text-center">
          <div className="animate-soft-float mb-4 flex justify-center text-gold-dim" aria-hidden>
            <Icon name="flame" className="h-12 w-12" />
          </div>
          <p className="text-muted">
            {config?.empty ??
              'Aucun dossier pour le moment. Créez-en un pour commencer par la rencontre avec la famille.'}
          </p>
          {(!config || config.stage === 1) && (
            <button
              onClick={handleCreate}
              disabled={creating}
              className="mt-5 rounded-md bg-gold px-4 py-2 text-sm font-medium text-ink transition hover:bg-gold-dim disabled:opacity-60"
            >
              + Créer votre premier dossier
            </button>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {ceremonies.map((c, i) => (
            <li
              key={c.id}
              style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
              className="group animate-fade-in-up flex items-center justify-between rounded-lg border border-line bg-panel px-5 py-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-gold-dim hover:shadow-lg hover:shadow-black/20"
            >
              <button
                className="flex-1 text-left"
                onClick={() => navigate(config ? config.path(c) : stagePath(c))}
              >
                <div className="flex items-center gap-3">
                  <span className="font-display text-lg text-fg">
                    {c.title || 'Sans titre'}
                  </span>
                  <span className="rounded-full border border-line px-2 py-0.5 text-xs text-muted">
                    {typeLabels[c.ceremonyType]}
                  </span>
                  {!config && <DossierSteps ceremony={c} />}
                </div>
                <p className="mt-1 text-sm text-muted">
                  {c.deceasedName ? `Pour ${c.deceasedName} · ` : ''}
                  {formatDate(c.date)} à {c.time} {c.location ? `· ${c.location}` : ''}
                </p>
              </button>
              <div className="flex items-center gap-2 opacity-0 transition-all duration-200 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100">
                <button
                  onClick={() => handleExportPdf(c)}
                  className="rounded-md border border-line px-3 py-1.5 text-xs text-muted transition-colors hover:border-gold-dim hover:text-fg"
                  title="Exporter le déroulé en PDF"
                >
                  PDF
                </button>
                <button
                  onClick={() => navigate(`/ceremonies/${c.id}/live`)}
                  className="rounded-md border border-gold-dim px-3 py-1.5 text-xs font-medium text-gold transition-colors hover:bg-panel-2"
                >
                  ▶ Régie live
                </button>
                <button
                  onClick={() => handleDelete(c.id)}
                  className="rounded-md border border-line px-3 py-1.5 text-xs text-muted transition-colors hover:border-danger hover:text-danger"
                >
                  Supprimer
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
