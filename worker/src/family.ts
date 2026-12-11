/**
 * Lien famille : un espace temporaire où la famille remplit elle-même les rubriques de la
 * rencontre depuis son téléphone. Le contenu est chiffré dans le navigateur (AES-GCM, clé
 * placée dans la partie « # » du lien, jamais envoyée au serveur) : ce service ne stocke
 * qu'un bloc illisible, effacé automatiquement à l'expiration du lien.
 *
 *   POST   /family/<id>   (jeton d'application) crée l'espace, avec son contenu initial
 *   GET    /family/<id>   lit le contenu chiffré (famille et agence)
 *   PUT    /family/<id>   enregistre le contenu chiffré (famille)
 *   DELETE /family/<id>   (jeton d'application) ferme l'accès avant l'expiration
 */

import { readTextCapped } from './secret'
import { deleteAllFamilyMedia } from './familyMedia'
import { verifyLicense, type LicenseEnv } from './license'

interface FamilyEnv extends LicenseEnv {
  RATE_LIMIT: KVNamespace
}

interface FamilyRecord {
  iv: string
  data: string
  expiresAt: number
  updatedAt: number
}

const ID_PATTERN = /^[A-Za-z0-9_-]{22}$/
const MAX_PAYLOAD_CHARS = 400_000
const MAX_TTL_DAYS = 14
/**
 * Délai minimal entre deux enregistrements d'un même lien. Le formulaire famille regroupe
 * déjà ses envois ; ce garde-fou empêche quelqu'un qui détient un lien de le marteler et
 * d'épuiser le quota d'écritures du service (ce qui bloquerait les autres familles).
 */
const MIN_WRITE_INTERVAL_MS = 1500
const key = (id: string) => `fam:${id}`

type Json = (data: unknown, status: number) => Response

function isEncryptedBody(b: unknown): b is { iv: string; data: string } {
  const body = b as { iv?: unknown; data?: unknown }
  return typeof body?.iv === 'string' && typeof body?.data === 'string' && body.iv.length <= 64
}

async function readBody(request: Request, json: Json): Promise<{ iv: string; data: string; ttlDays?: number } | Response> {
  const text = await readTextCapped(request, MAX_PAYLOAD_CHARS)
  if (text === null) return json({ error: 'Contenu trop volumineux.' }, 413)
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return json({ error: 'Contenu illisible.' }, 400)
  }
  if (!isEncryptedBody(body)) return json({ error: 'Contenu chiffré attendu.' }, 400)
  return body as { iv: string; data: string; ttlDays?: number }
}

async function put(env: FamilyEnv, id: string, record: FamilyRecord) {
  // KV impose au moins 60 s de durée de vie restante.
  const ttl = Math.max(60, Math.ceil((record.expiresAt - Date.now()) / 1000))
  await env.RATE_LIMIT.put(key(id), JSON.stringify(record), { expirationTtl: ttl })
}

/** Date d'expiration d'un espace encore ouvert, sinon null. */
export async function familyExpiry(env: FamilyEnv, id: string): Promise<number | null> {
  if (!ID_PATTERN.test(id)) return null
  const record = await env.RATE_LIMIT.get<FamilyRecord>(key(id), 'json')
  return record && record.expiresAt > Date.now() ? record.expiresAt : null
}

export async function handleFamily(request: Request, env: FamilyEnv, id: string, json: Json): Promise<Response> {
  if (!ID_PATTERN.test(id)) return json({ error: 'Lien invalide.' }, 404)
  // Créer ou fermer un espace : réservé aux postes munis d'une licence valide.
  const licence =
    request.method !== 'GET' && request.method !== 'PUT' ? await verifyLicense(request.headers.get('X-Licence'), env) : null
  const hasAppToken = licence !== null
  const existing = await env.RATE_LIMIT.get<FamilyRecord>(key(id), 'json')
  const alive = existing && existing.expiresAt > Date.now() ? existing : null

  switch (request.method) {
    case 'POST': {
      if (!hasAppToken) return json({ error: 'Accès refusé : licence non reconnue, expirée ou suspendue.' }, 401)
      if (existing) return json({ error: 'Ce lien existe déjà.' }, 409)
      // Au plus 30 nouveaux liens famille par jour et par licence : une clé diffusée ne
      // peut pas remplir l'espace de stockage du service.
      const dayKey = `fam-day:${licence!.id}:${new Date().toISOString().slice(0, 10)}`
      const createdToday = Number((await env.RATE_LIMIT.get(dayKey)) ?? '0')
      if (createdToday >= 30) return json({ error: "Limite de 30 liens famille par jour atteinte pour cette licence." }, 429)
      await env.RATE_LIMIT.put(dayKey, String(createdToday + 1), { expirationTtl: 90_000 })
      const body = await readBody(request, json)
      if (body instanceof Response) return body
      const days = Math.min(MAX_TTL_DAYS, Math.max(1, Number(body.ttlDays) || 7))
      const record: FamilyRecord = { iv: body.iv, data: body.data, expiresAt: Date.now() + days * 86_400_000, updatedAt: Date.now() }
      await put(env, id, record)
      return json({ expiresAt: record.expiresAt, updatedAt: record.updatedAt }, 201)
    }
    case 'GET': {
      if (!alive) return json({ error: 'Ce lien a expiré ou a été fermé.' }, 404)
      return json(alive, 200)
    }
    case 'PUT': {
      if (!alive) return json({ error: 'Ce lien a expiré ou a été fermé.' }, 404)
      if (Date.now() - alive.updatedAt < MIN_WRITE_INTERVAL_MS) {
        return json({ error: 'Enregistrements trop rapprochés, nouvel essai dans un instant.' }, 429)
      }
      const body = await readBody(request, json)
      if (body instanceof Response) return body
      const record: FamilyRecord = { iv: body.iv, data: body.data, expiresAt: alive.expiresAt, updatedAt: Date.now() }
      await put(env, id, record)
      return json({ updatedAt: record.updatedAt, expiresAt: record.expiresAt }, 200)
    }
    case 'DELETE': {
      if (!hasAppToken) return json({ error: 'Accès refusé : licence non reconnue, expirée ou suspendue.' }, 401)
      await env.RATE_LIMIT.delete(key(id))
      await deleteAllFamilyMedia(env, id)
      return json({ ok: true }, 200)
    }
    default:
      return json({ error: 'Méthode non autorisée.' }, 405)
  }
}
